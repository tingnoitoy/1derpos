import { useState } from "react";

export default function TestHMR() {
  const [count, setCount] = useState(0);

  return (
    <div style={{ padding: "20px", border: "2px solid red" }}>
      <h1>🔥 HMR Test Component</h1>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <p style={{ color: "green" }}>
        ✅ If you see changes without page reload, HMR is working!
      </p>
      <p style={{ color: "blue" }}>
        Test: Change this text and save to see HMR in action
      </p>
    </div>
  );
}
