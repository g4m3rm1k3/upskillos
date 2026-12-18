// @vitest-environment node
import { expect, it } from 'vitest'
import { findUndefinedNames } from './cell-names.mjs'

it('finds the names that nothing in a cell defines', () => {
  const cases = [
    { finds: ['colour'], code: 'button.onclick = () => draw(colour)\nfunction draw() {}', html: '<button id="button"></button>' },
    { finds: ['filter'], code: 'function filter() {}', html: '<input oninput="filter()">' },
    { finds: ['setBase'], code: 'function setBase() {}\nlist.innerHTML = \'<b onclick="setBase(\' + 2 + \')">2</b>\'', html: '<p id="list"></p>' },
    { finds: ['THREE'], code: 'new THREE.Scene()' },
    { finds: [], code: 'new THREE.Scene()', html: '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>' },
    { finds: [], code: 'window.draw = () => {}', html: '<button onclick="draw()"></button>' },
    { finds: [], code: 'if (typeof arm !== "undefined") console.log(arm)' },
    { finds: [], code: 'const data = await fetch("/x"); for (const row of data) console.log(row)' },
  ]
  expect(findUndefinedNames(cases)).toEqual(cases.map(({ finds }) => finds))
}, 60_000)
