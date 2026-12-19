import SteppedProof from '../../../components/viz/SteppedProof.jsx'

/** A worked solution that the lesson supplies. */
export default function StepByStepMathViz({ solution }) {
  return solution?.steps?.length ? <SteppedProof kind="Worked solution" proof={solution} /> : null
}
