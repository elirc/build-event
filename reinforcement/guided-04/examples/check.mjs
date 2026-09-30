import test from 'node:test';
import assert from 'node:assert/strict';
import { allocateRequests as subject } from '../../interview-03/_interviewer/reference.mjs';
const examples=[
  {
    "label": "A later smaller request can fit",
    "args": [
      5,
      [
        {
          "id": "A",
          "quantity": 4
        },
        {
          "id": "B",
          "quantity": 2
        },
        {
          "id": "C",
          "quantity": 1
        }
      ]
    ],
    "expected": {
      "decisions": [
        {
          "id": "A",
          "status": "accepted"
        },
        {
          "id": "B",
          "status": "denied"
        },
        {
          "id": "C",
          "status": "accepted"
        }
      ],
      "remaining": 0
    }
  },
  {
    "label": "Zero capacity rejects positive demand",
    "args": [
      0,
      [
        {
          "id": "A",
          "quantity": 1
        }
      ]
    ],
    "expected": {
      "decisions": [
        {
          "id": "A",
          "status": "denied"
        }
      ],
      "remaining": 0
    }
  },
  {
    "label": "No requests preserve remaining inventory",
    "args": [
      7,
      []
    ],
    "expected": {
      "decisions": [],
      "remaining": 7
    }
  }
];
function freeze(value) {
  if(value && typeof value==='object') {
    for(const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
for(const example of examples) {
  test(example.label,()=>{
    const args=structuredClone(example.args);
    const before=structuredClone(args);
    freeze(args);
    assert.deepEqual(subject(...args),example.expected);
    assert.deepEqual(args,before);
  });
}
