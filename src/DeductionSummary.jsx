export default function DeductionSummary({count, visible}) {
  return <div id="deduction-count" className="deduction-progress" role="status" aria-atomic="true" hidden={!visible}>
    <div className="deduction-strip">
      <p className="deduction-title">Deduction progress</p>
      <p><strong>{count}</strong> possible {count === 1 ? 'answer' : 'answers'} remaining</p>
    </div>
  </div>;
}
