// The six-joint arm in 3D.
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { fk3d } from './kinematics.js'

const ARM3D_COLORS = [0xf59e0b,0x818cf8,0xf43f5e,0x10b981,0x22d3ee,0xf97316];

// FK3D uses x=forward, y=left, z=up.  Three.js: x=right, y=up, z=toward viewer.
// Mapping: FK3D(x,y,z) → Three.js(x, z, -y) scaled by SC3.
const SC3 = 0.01; // mm → Three.js units  (1 unit = 100 mm)
const toTHREE = M => new THREE.Vector3(M[0][3]*SC3, M[2][3]*SC3, -M[1][3]*SC3);

// ================================================================
//  ARM 3D CANVAS  — Three.js 6-DOF render
// ================================================================
export function Arm3DCanvas({ angles, waypoints, highlightWpIdx, target3d, target3dTol, obstacles3d }) {
  const mountRef    = useRef(null);
  const threeRef    = useRef(null); // {scene, camera, renderer, controls, armGroup, wpGroup, tgtGroup, obsGroup}
  const armObjsRef  = useRef([]);
  const wpObjsRef   = useRef([]);
  const tgtObjsRef  = useRef([]);
  const obsObjsRef  = useRef([]);
  const rafRef3    = useRef(null);

  // ── Bootstrap Three.js (once) ───────────────────────────────────
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || threeRef.current) return;

    const W = mount.clientWidth  || 620;
    const H = mount.clientHeight || 520;

    const renderer = new THREE.WebGLRenderer({ antialias:true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setClearColor(0x060e1a);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060e1a, 0.012);

    const camera = new THREE.PerspectiveCamera(42, W/H, 0.1, 200);
    camera.position.set(6, 5, 6);
    camera.lookAt(0, 2, 0);

    scene.add(new THREE.AmbientLight(0x4a6090, 1.1));
    const dir = new THREE.DirectionalLight(0xc8e0ff, 1.6);
    dir.position.set(4, 8, 3);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    scene.add(dir);
    scene.add(new THREE.PointLight(0x3050a0, 0.4, 20));

    const grid = new THREE.GridHelper(14, 28, 0x1a2e4a, 0x101c30);
    scene.add(grid);

    const floorMat = new THREE.MeshStandardMaterial({ color:0x050c18, roughness:1 });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(5, 64), floorMat);
    floor.rotation.x = -Math.PI/2;
    floor.position.y = 0.001;
    floor.receiveShadow = true;
    scene.add(floor);

    const baseMat = new THREE.MeshStandardMaterial({ color:0x0d1828, metalness:0.8, roughness:0.2 });
    const base    = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.2, 32), baseMat);
    base.position.y = 0.1;
    base.castShadow = true;
    scene.add(base);
    const ringMat = new THREE.MeshStandardMaterial({ color:0x2a4060, metalness:0.9, roughness:0.1 });
    const ring    = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 8, 32), ringMat);
    ring.rotation.x = Math.PI/2;
    ring.position.y  = 0.19;
    scene.add(ring);

    const armGroup = new THREE.Group();  scene.add(armGroup);
    const wpGroup  = new THREE.Group();  scene.add(wpGroup);
    const tgtGroup = new THREE.Group();  scene.add(tgtGroup);
    const obsGroup = new THREE.Group();  scene.add(obsGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 2, 0);
    controls.enableDamping  = true;
    controls.dampingFactor  = 0.08;
    controls.minDistance    = 2;
    controls.maxDistance    = 25;
    controls.maxPolarAngle  = Math.PI * 0.85;

    threeRef.current = { scene, camera, renderer, controls, armGroup, wpGroup, tgtGroup, obsGroup };

    const ro = new ResizeObserver(() => {
      const W2 = mount.clientWidth, H2 = mount.clientHeight;
      if (!W2 || !H2) return;
      camera.aspect = W2/H2;
      camera.updateProjectionMatrix();
      renderer.setSize(W2, H2);
    });
    ro.observe(mount);

    const animate = () => {
      rafRef3.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafRef3.current);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
      threeRef.current = null;
    };
  }, []);

  // ── Rebuild arm geometry on angle change ───────────────────────
  useEffect(() => {
    if (!threeRef.current) return;
    const { armGroup } = threeRef.current;

    armObjsRef.current.forEach(o => {
      o.geometry?.dispose();
      if (Array.isArray(o.material)) o.material.forEach(m=>m.dispose());
      else o.material?.dispose();
      armGroup.remove(o);
    });
    armObjsRef.current = [];

    const frames = fk3d(angles);
    const objs   = [];

    const addObj = (obj) => { armGroup.add(obj); objs.push(obj); return obj; };

    frames.forEach((T, i) => {
      if (i === frames.length-1) return;
      const col = ARM3D_COLORS[i % ARM3D_COLORS.length];
      const p1  = toTHREE(T);
      const p2  = toTHREE(frames[i+1]);
      const d   = p1.distanceTo(p2);

      // Link cylinder
      if (d > 0.01) {
        const dir = p2.clone().sub(p1).normalize();
        const mid = p1.clone().add(p2).multiplyScalar(0.5);
        const r   = i < 3 ? 0.09 : 0.07;
        const geo = new THREE.CylinderGeometry(r, r, d, 14);
        const mat = new THREE.MeshStandardMaterial({
          color:col, metalness:0.55, roughness:0.35,
          emissive:col, emissiveIntensity:0.07,
        });
        const link = addObj(new THREE.Mesh(geo, mat));
        link.position.copy(mid);
        link.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), dir);
        link.castShadow = true;
      }

      // Joint sphere
      const jSphere = addObj(new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 16, 16),
        new THREE.MeshStandardMaterial({ color:0x0d1828, metalness:0.8, roughness:0.2, emissive:col, emissiveIntensity:0.3 })
      ));
      jSphere.position.copy(p1);
      jSphere.castShadow = true;

      // Joint ring
      const jRing = addObj(new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.035, 8, 24),
        new THREE.MeshStandardMaterial({ color:col, metalness:0.8, roughness:0.15 })
      ));
      jRing.position.copy(p1);
      if (d > 0.01) {
        jRing.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), p2.clone().sub(p1).normalize());
      }
    });

    // End-effector
    const tipT  = frames[frames.length-1];
    const tipP  = toTHREE(tipT);
    const xDir3 = new THREE.Vector3(tipT[0][0], tipT[2][0], -tipT[1][0]).normalize();
    const yDir3 = new THREE.Vector3(tipT[0][1], tipT[2][1], -tipT[1][1]).normalize();
    const zDir3 = new THREE.Vector3(tipT[0][2], tipT[2][2], -tipT[1][2]).normalize();

    addObj(new THREE.Mesh(
      new THREE.SphereGeometry(0.10, 16, 16),
      new THREE.MeshStandardMaterial({ color:0xe2f0ff, metalness:0.5, roughness:0.4, emissive:0x4060a0, emissiveIntensity:0.35 })
    )).position.copy(tipP);

    // Gripper fingers
    [-1, 1].forEach(side => {
      const fp  = tipP.clone().add(yDir3.clone().multiplyScalar(0.18*side)).add(xDir3.clone().multiplyScalar(0.12));
      const fgr = addObj(new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.22, 0.055),
        new THREE.MeshStandardMaterial({ color:0xc8d8f0, metalness:0.4, roughness:0.5 })
      ));
      fgr.position.copy(fp);
      fgr.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), xDir3);
      fgr.castShadow = true;
    });

    // Coordinate frame at tip  (X=red, Y=green, Z=blue)
    const axLen = 0.36;
    [[xDir3,0xff3333],[yDir3,0x33ff33],[zDir3,0x3366ff]].forEach(([d,c]) => {
      const geo  = new THREE.BufferGeometry().setFromPoints([tipP, tipP.clone().add(d.clone().multiplyScalar(axLen))]);
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color:c }));
      armGroup.add(line);
      objs.push(line);
    });

    armObjsRef.current = objs;
  }, [angles]);

  // ── Update waypoint path overlay ───────────────────────────────
  useEffect(() => {
    if (!threeRef.current) return;
    const { wpGroup } = threeRef.current;

    wpObjsRef.current.forEach(o => {
      o.geometry?.dispose();
      if (Array.isArray(o.material)) o.material.forEach(m=>m.dispose());
      else o.material?.dispose();
      wpGroup.remove(o);
    });
    wpObjsRef.current = [];
    if (!waypoints || waypoints.length === 0) return;

    const objs  = [];
    const tipPts = waypoints.map(wp => {
      const fr = fk3d(wp);
      return toTHREE(fr[fr.length-1]);
    });

    if (tipPts.length > 1) {
      const geo  = new THREE.BufferGeometry().setFromPoints(tipPts);
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color:0x00c2a8, linewidth:2 }));
      wpGroup.add(line);
      objs.push(line);
    }

    tipPts.forEach((pos, i) => {
      const hl     = i === highlightWpIdx;
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(hl ? 0.13 : 0.09, 16, 16),
        new THREE.MeshStandardMaterial({ color:hl?0x10b981:0x00c2a8, emissive:hl?0x10b981:0x005040, emissiveIntensity:hl?0.55:0.25 })
      );
      sphere.position.copy(pos);
      wpGroup.add(sphere);
      objs.push(sphere);
    });

    wpObjsRef.current = objs;
  }, [waypoints, highlightWpIdx]);

  // ── Target sphere for 3D missions ──────────────────────────────
  useEffect(() => {
    if (!threeRef.current) return;
    const { tgtGroup, scene } = threeRef.current;

    tgtObjsRef.current.forEach(o => {
      o.geometry?.dispose();
      if (Array.isArray(o.material)) o.material.forEach(m=>m.dispose());
      else o.material?.dispose();
      tgtGroup.remove(o);
    });
    tgtObjsRef.current = [];
    if (!target3d) return;

    const [tx,ty,tz] = target3d;
    const pos = new THREE.Vector3(tx*SC3, tz*SC3, -ty*SC3);

    // Tolerance zone (wireframe sphere)
    const tolR = (target3dTol||35)*SC3;
    const tolGeo = new THREE.SphereGeometry(tolR, 20, 20);
    const tolMat = new THREE.MeshBasicMaterial({ color:0x10b981, wireframe:true, opacity:0.18, transparent:true });
    const tolMesh = new THREE.Mesh(tolGeo, tolMat);
    tolMesh.position.copy(pos);
    tgtGroup.add(tolMesh);
    tgtObjsRef.current.push(tolMesh);

    // Target centre sphere
    const tgtGeo = new THREE.SphereGeometry(0.10, 16, 16);
    const tgtMat = new THREE.MeshStandardMaterial({ color:0x10b981, emissive:0x10b981, emissiveIntensity:0.7, transparent:true, opacity:0.9 });
    const tgtMesh = new THREE.Mesh(tgtGeo, tgtMat);
    tgtMesh.position.copy(pos);
    tgtGroup.add(tgtMesh);
    tgtObjsRef.current.push(tgtMesh);

    // Crosshair lines through target
    [[1,0,0],[0,1,0],[0,0,1]].forEach(d => {
      const pts = [
        pos.clone().add(new THREE.Vector3(...d).multiplyScalar(-tolR*1.4)),
        pos.clone().add(new THREE.Vector3(...d).multiplyScalar( tolR*1.4)),
      ];
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color:0x10b981, opacity:0.4, transparent:true }));
      tgtGroup.add(line);
      tgtObjsRef.current.push(line);
    });

  }, [target3d, target3dTol]);

  // ── 3D obstacle rendering ──────────────────────────────────────
  useEffect(() => {
    if (!threeRef.current) return;
    const { obsGroup } = threeRef.current;

    obsObjsRef.current.forEach(o => {
      o.geometry?.dispose();
      if (Array.isArray(o.material)) o.material.forEach(m=>m.dispose());
      else o.material?.dispose();
      obsGroup.remove(o);
    });
    obsObjsRef.current = [];
    if (!obstacles3d || obstacles3d.length===0) return;

    const objs = [];
    obstacles3d.forEach(obs => {
      const pos = new THREE.Vector3(obs.cx*SC3, obs.cz*SC3, -obs.cy*SC3);
      const r = obs.r * SC3;

      // Outer wireframe shell
      const wfGeo = new THREE.SphereGeometry(r, 18, 18);
      const wfMat = new THREE.MeshBasicMaterial({ color:0xf43f5e, wireframe:true, opacity:0.2, transparent:true });
      const wfMesh = new THREE.Mesh(wfGeo, wfMat);
      wfMesh.position.copy(pos);
      obsGroup.add(wfMesh); objs.push(wfMesh);

      // Semi-transparent fill
      const fillGeo = new THREE.SphereGeometry(r*0.96, 18, 18);
      const fillMat = new THREE.MeshStandardMaterial({ color:0xf43f5e, opacity:0.10, transparent:true, roughness:1 });
      const fillMesh = new THREE.Mesh(fillGeo, fillMat);
      fillMesh.position.copy(pos);
      obsGroup.add(fillMesh); objs.push(fillMesh);

      // Bright equator ring
      const ringGeo = new THREE.TorusGeometry(r, r*0.03, 8, 36);
      const ringMat = new THREE.MeshBasicMaterial({ color:0xf43f5e });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.copy(pos);
      ringMesh.rotation.x = Math.PI/2;
      obsGroup.add(ringMesh); objs.push(ringMesh);
    });

    obsObjsRef.current = objs;
  }, [obstacles3d]);

  return (
    <div ref={mountRef} style={{ width:"100%", height:"100%", position:"relative" }}>
      <div style={{
        position:"absolute", top:8, left:8, background:"#050c18",
        padding:"5px 10px", borderRadius:5, fontSize:9,
        color:"#94a3b8", letterSpacing:1, pointerEvents:"none", userSelect:"none",
      }}>ORBIT: drag  ·  ZOOM: scroll  ·  PAN: right-drag</div>
    </div>
  );
}
