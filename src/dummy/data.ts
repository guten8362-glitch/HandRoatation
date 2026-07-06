/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Patient, PhysicalExercise, DeviceConfig, MedicalNotification } from '../types';

export const INITIAL_NOTIFICATIONS: MedicalNotification[] = [
  {
    id: 'n1',
    time: '10 mins ago',
    type: 'alert',
    message: 'ROM limit threshold of 145° reached by Sarah Jenkins during Shoulder Flexion.',
    read: false,
    patientId: 'PT-8891',
  },
  {
    id: 'n2',
    time: '1 hour ago',
    type: 'warning',
    message: 'Sensor battery low (15%) on ESP32-Wear-B. Replacement suggested.',
    read: false,
  },
  {
    id: 'n3',
    time: '2 hours ago',
    type: 'success',
    message: 'Robert Chen completed all assigned home rehabilitation exercises with 95% compliance.',
    read: true,
    patientId: 'PT-4102',
  },
  {
    id: 'n4',
    time: 'Yesterday',
    type: 'info',
    message: 'New clinical guidelines for cervical spine traction rehabilitation updated in system.',
    read: true,
  },
];

export const INITIAL_DEVICES: DeviceConfig[] = [
  {
    id: 'ESP-001',
    name: 'ESP32-Wear-A (Shoulder/Upper Arm)',
    macAddress: '3C:61:05:A4:8B:12',
    battery: 92,
    signal: 95,
    status: 'Connected',
    sensorHealth: 'Healthy',
    firmwareVersion: 'v2.4.1-rc1',
    lastSync: '03:28:15',
    calibrationOffset: 0.8,
  },
  {
    id: 'ESP-002',
    name: 'ESP32-Wear-B (Forearm/Elbow)',
    macAddress: '3C:61:05:A4:9C:34',
    battery: 15,
    signal: 82,
    status: 'Connected',
    sensorHealth: 'Healthy',
    firmwareVersion: 'v2.4.1-rc1',
    lastSync: '03:25:40',
    calibrationOffset: -1.2,
  },
  {
    id: 'ESP-003',
    name: 'ESP32-Knee-A (Femoral/Tibial Leg)',
    macAddress: '4E:82:11:C5:12:DF',
    battery: 88,
    signal: 91,
    status: 'Disconnected',
    sensorHealth: 'Healthy',
    firmwareVersion: 'v2.3.0',
    lastSync: 'Yesterday',
    calibrationOffset: 0.0,
  },
];

export const PHYSICAL_EXERCISES: PhysicalExercise[] = [
  {
    id: 'EX-SHO-FLEX',
    name: 'Shoulder Flexion',
    joint: 'Shoulder Joint',
    description: 'Raising the arm straight forward and up above the head. Essential for retrieving objects, grooming, and overhead activities.',
    targetAngle: 150,
    reps: 10,
    difficulty: 'Beginner',
    category: 'Shoulder',
    instructions: [
      'Stand or sit upright with your arm at your side, thumb pointing forward.',
      'Slowly raise your arm straight forward and then upward as high as comfortable.',
      'Maintain a straight elbow throughout the movement.',
      'Hold the elevated position for 2 seconds (optional target).',
      'Slowly lower the arm back to the starting position.'
    ],
    precautions: [
      'Do not arch your lower back to force extra height.',
      'Stop if you experience pinching pain in the tip of the shoulder.'
    ]
  },
  {
    id: 'EX-SHO-ABD',
    name: 'Shoulder Abduction',
    joint: 'Shoulder Joint',
    description: 'Moving the arm outward and up to the side. Vital for dressing, reaching laterally, and arm coordination.',
    targetAngle: 140,
    reps: 10,
    difficulty: 'Intermediate',
    category: 'Shoulder',
    instructions: [
      'Stand tall with your arm at your side, palm facing inward.',
      'Slowly raise your arm outward to the side and up, keeping your palm facing forward as you ascend.',
      'Keep your shoulder blades pulled back and down.',
      'Return to the starting position in a slow, controlled descent.'
    ],
    precautions: [
      'Keep your neck relaxed; do not shrug your shoulders to complete the movement.',
      'Ensure the motion remains strictly in the lateral plane.'
    ]
  },
  {
    id: 'EX-SHO-ROT',
    name: 'Shoulder External Rotation',
    joint: 'Shoulder Joint',
    description: 'Rotating the upper arm outward while keeping the elbow bent. Essential for hair combing and throwing mechanics.',
    targetAngle: 75,
    reps: 12,
    difficulty: 'Intermediate',
    category: 'Shoulder',
    instructions: [
      'Stand with your elbow bent to 90 degrees, tucked against your side, palm facing inward.',
      'Keeping your elbow pinned to your ribcage, rotate your hand outward away from your body.',
      'Hold the end range for 1-2 seconds.',
      'Slowly return the hand to the starting position across your stomach.'
    ],
    precautions: [
      'Do not allow the elbow to drift away from your torso.',
      'Keep your wrist neutral; do not bend the wrist to fake extra rotation.'
    ]
  },
  {
    id: 'EX-ELB-FLEX',
    name: 'Elbow Flexion',
    joint: 'Elbow Joint',
    description: 'Bending the elbow to move the forearm toward the upper arm. Vital for eating, drinking, and lifting things.',
    targetAngle: 135,
    reps: 12,
    difficulty: 'Beginner',
    category: 'Elbow',
    instructions: [
      'Hold your arm at your side, palm facing forward.',
      'Slowly bend your elbow, bringing your hand up toward your shoulder.',
      'Keep your upper arm stationary and close to your body.',
      'Slowly lower your hand back down, fully straightening the elbow.'
    ],
    precautions: [
      'Do not rock your body or swing your upper arm.',
      'Ensure complete extension at the bottom of each repetition.'
    ]
  },
  {
    id: 'EX-KNE-EXT',
    name: 'Knee Extension',
    joint: 'Knee Joint',
    description: 'Straightening the knee joint from a bent position. Crucial for gait, climbing stairs, and standing up.',
    targetAngle: 10, // Close to 0° (full extension)
    reps: 15,
    difficulty: 'Beginner',
    category: 'Knee',
    instructions: [
      'Sit tall in a sturdy chair with your back supported and knees bent to 90 degrees.',
      'Slowly lift and straighten one leg out in front of you.',
      'Squeeze the quadriceps muscle at the top of the movement and hold for 2 seconds.',
      'Slowly lower your leg back to the starting position.'
    ],
    precautions: [
      'Do not lock the knee joint violently.',
      'Ensure you are not leaning back to aid the leg lift.'
    ]
  },
  {
    id: 'EX-KNE-FLEX',
    name: 'Knee Flexion (Heel Slides)',
    joint: 'Knee Joint',
    description: 'Bending the knee joint, sliding the heel toward the buttocks. Critical for sitting, squatting, and climbing.',
    targetAngle: 120,
    reps: 12,
    difficulty: 'Beginner',
    category: 'Knee',
    instructions: [
      'Lie on your back on a firm bed or treatment table with legs straight.',
      'Slowly slide your heel toward your buttocks, bending your knee and keeping your foot on the surface.',
      'Slide your foot back down until the leg is fully straight again.'
    ],
    precautions: [
      'Do not force the knee past sharp pain thresholds.',
      'Ensure the hip remains stable without excessive twisting.'
    ]
  },
  {
    id: 'EX-HIP-FLEX',
    name: 'Hip Flexion (Straight Leg Raise)',
    joint: 'Hip Joint',
    description: 'Lifting the entire straightened leg upwards at the hip joint. Important for stepping over objects and core strength.',
    targetAngle: 60,
    reps: 10,
    difficulty: 'Intermediate',
    category: 'Hip',
    instructions: [
      'Lie flat on your back. Bend one knee and place that foot flat on the bed/floor to support your back.',
      'Straighten the other leg completely, pulling your toes toward you.',
      'Slowly lift the straight leg up to the height of the opposite knee (approx. 45-60 degrees).',
      'Hold for 1 second, then lower it with complete control.'
    ],
    precautions: [
      'Keep your lower back flat on the ground. Do not allow it to arch.',
      'The knee of the active leg must remain absolutely straight.'
    ]
  },
  {
    id: 'EX-WRI-FLEX',
    name: 'Wrist Flexion',
    joint: 'Wrist Joint',
    description: 'Bending the wrist downward toward the palm. Important for typing, writing, and manual dexterity.',
    targetAngle: 60,
    reps: 15,
    difficulty: 'Beginner',
    category: 'Wrist',
    instructions: [
      'Rest your forearm on a table with your wrist hanging off the edge and your palm facing downward.',
      'Keep your forearm flat on the table.',
      'Slowly raise your hand upward, then bend it downward as far as comfortable.',
      'Focus strictly on bending at the wrist joint.'
    ],
    precautions: [
      'Do not raise your elbow off the table.',
      'Avoid gripping your hand into a tight fist; keep fingers relaxed.'
    ]
  }
];

export const INITIAL_PATIENTS: Patient[] = [
  {
    id: 'PT-8891',
    name: 'Sarah Jenkins',
    age: 44,
    gender: 'Female',
    doctor: 'Dr. Raymond Carver',
    affectedJoint: 'Shoulder (Right)',
    lastVisit: '2026-07-02',
    progress: 68,
    status: 'Active',
    diagnosis: 'Rotator Cuff Tendinitis & Impingement Syndrome',
    onsetDate: '2026-05-12',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
    romHistory: [
      { date: 'May 15', angle: 85, targetAngle: 150, painLevel: 8 },
      { date: 'May 28', angle: 95, targetAngle: 150, painLevel: 7 },
      { date: 'Jun 10', angle: 110, targetAngle: 150, painLevel: 5 },
      { date: 'Jun 22', angle: 125, targetAngle: 150, painLevel: 4 },
      { date: 'Jul 02', angle: 138, targetAngle: 150, painLevel: 2 },
    ],
    painHistory: [
      { date: 'May 15', score: 8 },
      { date: 'May 28', score: 7 },
      { date: 'Jun 10', score: 5 },
      { date: 'Jun 22', score: 4 },
      { date: 'Jul 02', score: 2 },
    ],
    sessions: [
      {
        id: 'S-201',
        date: '2026-07-02',
        exerciseName: 'Shoulder Flexion',
        duration: 480,
        repsCompleted: 10,
        repsTarget: 10,
        maxAngle: 138,
        minAngle: 5,
        rom: 133,
        qualityScore: 92,
        painLevel: 2,
        clinicianNotes: 'Excellent ROM improvement. Symmetrical shoulder blade tracking is beginning to look natural. Mild discomfort at the end-range of 135°.'
      },
      {
        id: 'S-194',
        date: '2026-06-22',
        exerciseName: 'Shoulder Flexion',
        duration: 450,
        repsCompleted: 10,
        repsTarget: 10,
        maxAngle: 125,
        minAngle: 8,
        rom: 117,
        qualityScore: 84,
        painLevel: 4,
        clinicianNotes: 'Some lateral torso compensation seen around 120° elevation. Instructed patient to focus on core stability.'
      },
      {
        id: 'S-182',
        date: '2026-06-10',
        exerciseName: 'Shoulder Flexion',
        duration: 420,
        repsCompleted: 8,
        repsTarget: 10,
        maxAngle: 110,
        minAngle: 12,
        rom: 98,
        qualityScore: 78,
        painLevel: 5,
        clinicianNotes: 'Stiffness present. Modified exercise range to avoid impingement trigger points. Advised warm compress.'
      }
    ],
    assignedExercises: [
      {
        id: 'EX-SHO-FLEX',
        name: 'Shoulder Flexion',
        joint: 'Shoulder Joint',
        targetAngle: 150,
        repsTarget: 10,
        instructions: [
          'Raise right arm slowly straight forward and upward.',
          'Hold at peak elevation for 2 seconds.',
          'Bring down under complete eccentric control.'
        ]
      },
      {
        id: 'EX-SHO-ABD',
        name: 'Shoulder Abduction',
        joint: 'Shoulder Joint',
        targetAngle: 140,
        repsTarget: 10,
        instructions: [
          'Raise right arm outwards to the side.',
          'Keep torso stable. Avoid side bending.',
          'Slowly control descent.'
        ]
      }
    ]
  },
  {
    id: 'PT-4102',
    name: 'Robert Chen',
    age: 58,
    gender: 'Male',
    doctor: 'Dr. Raymond Carver',
    affectedJoint: 'Knee (Left)',
    lastVisit: '2026-07-05',
    progress: 88,
    status: 'Active',
    diagnosis: 'Post-Op Total Knee Arthroplasty (TKA)',
    onsetDate: '2026-04-20',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
    romHistory: [
      { date: 'Apr 25', angle: 45, targetAngle: 120, painLevel: 9 },
      { date: 'May 10', angle: 65, targetAngle: 120, painLevel: 8 },
      { date: 'May 25', angle: 85, targetAngle: 120, painLevel: 6 },
      { date: 'Jun 15', angle: 100, targetAngle: 120, painLevel: 4 },
      { date: 'Jul 05', angle: 115, targetAngle: 120, painLevel: 2 },
    ],
    painHistory: [
      { date: 'Apr 25', score: 9 },
      { date: 'May 10', score: 8 },
      { date: 'May 25', score: 6 },
      { date: 'Jun 15', score: 4 },
      { date: 'Jul 05', score: 2 },
    ],
    sessions: [
      {
        id: 'S-205',
        date: '2026-07-05',
        exerciseName: 'Knee Flexion (Heel Slides)',
        duration: 600,
        repsCompleted: 12,
        repsTarget: 12,
        maxAngle: 115,
        minAngle: 0,
        rom: 115,
        qualityScore: 95,
        painLevel: 2,
        clinicianNotes: 'Exceptional quad contraction. Extension is fully restored to 0° neutral, flexion is within normal functional parameters.'
      },
      {
        id: 'S-191',
        date: '2026-06-15',
        exerciseName: 'Knee Flexion (Heel Slides)',
        duration: 540,
        repsCompleted: 10,
        repsTarget: 12,
        maxAngle: 100,
        minAngle: 2,
        rom: 98,
        qualityScore: 88,
        painLevel: 4,
        clinicianNotes: 'Completed set with mild stiffness. Scar mobilization performed. Active flexion progress is steady.'
      }
    ],
    assignedExercises: [
      {
        id: 'EX-KNE-EXT',
        name: 'Knee Extension',
        joint: 'Knee Joint',
        targetAngle: 0,
        repsTarget: 15,
        instructions: [
          'Sit in high chair and straighten left knee fully.',
          'Hold extension for 2 seconds.',
          'Lower under control.'
        ]
      },
      {
        id: 'EX-KNE-FLEX',
        name: 'Knee Flexion (Heel Slides)',
        joint: 'Knee Joint',
        targetAngle: 120,
        repsTarget: 12,
        instructions: [
          'Lie down and slide left heel back towards hip.',
          'Squeeze hamstring at end of range.',
          'Slide heel back to straight leg.'
        ]
      }
    ]
  },
  {
    id: 'PT-1052',
    name: 'Marcus Vance',
    age: 29,
    gender: 'Male',
    doctor: 'Dr. Raymond Carver',
    affectedJoint: 'Elbow (Right)',
    lastVisit: '2026-06-30',
    progress: 35,
    status: 'Active',
    diagnosis: 'Lateral Epicondylitis & Post-Fracture Stiffness',
    onsetDate: '2026-05-01',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
    romHistory: [
      { date: 'May 05', angle: 80, targetAngle: 135, painLevel: 6 },
      { date: 'May 20', angle: 85, targetAngle: 135, painLevel: 5 },
      { date: 'Jun 12', angle: 92, targetAngle: 135, painLevel: 5 },
      { date: 'Jun 30', angle: 105, targetAngle: 135, painLevel: 4 },
    ],
    painHistory: [
      { date: 'May 05', score: 6 },
      { date: 'May 20', score: 5 },
      { date: 'Jun 12', score: 5 },
      { date: 'Jun 30', score: 4 },
    ],
    sessions: [
      {
        id: 'S-198',
        date: '2026-06-30',
        exerciseName: 'Elbow Flexion',
        duration: 400,
        repsCompleted: 10,
        repsTarget: 12,
        maxAngle: 105,
        minAngle: 15,
        rom: 90,
        qualityScore: 81,
        painLevel: 4,
        clinicianNotes: 'Joint tightness around end extension and deep flexion. Needs persistent tissue release.'
      }
    ],
    assignedExercises: [
      {
        id: 'EX-ELB-FLEX',
        name: 'Elbow Flexion',
        joint: 'Elbow Joint',
        targetAngle: 135,
        repsTarget: 12,
        instructions: [
          'Slowly bend elbow with Palm facing forward.',
          'Hold hand at shoulder for 1 second.',
          'Return and straighten elbow fully.'
        ]
      }
    ]
  },
  {
    id: 'PT-5290',
    name: 'Elena Rostova',
    age: 36,
    gender: 'Female',
    doctor: 'Dr. Raymond Carver',
    affectedJoint: 'Hip (Left)',
    lastVisit: '2026-07-01',
    progress: 55,
    status: 'Active',
    diagnosis: 'Hip Femoroacetabular Impingement (FAI)',
    onsetDate: '2026-06-03',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
    romHistory: [
      { date: 'Jun 05', angle: 30, targetAngle: 60, painLevel: 7 },
      { date: 'Jun 18', angle: 42, targetAngle: 60, painLevel: 5 },
      { date: 'Jul 01', angle: 48, targetAngle: 60, painLevel: 3 },
    ],
    painHistory: [
      { date: 'Jun 05', score: 7 },
      { date: 'Jun 18', score: 5 },
      { date: 'Jul 01', score: 3 },
    ],
    sessions: [
      {
        id: 'S-200',
        date: '2026-07-01',
        exerciseName: 'Hip Flexion (Straight Leg Raise)',
        duration: 450,
        repsCompleted: 10,
        repsTarget: 10,
        maxAngle: 48,
        minAngle: 0,
        rom: 48,
        qualityScore: 89,
        painLevel: 3,
        clinicianNotes: 'Core activation is excellent. Leg raise path is straight, indicating improved hip flexor and quad synergy.'
      }
    ],
    assignedExercises: [
      {
        id: 'EX-HIP-FLEX',
        name: 'Hip Flexion (Straight Leg Raise)',
        joint: 'Hip Joint',
        targetAngle: 60,
        repsTarget: 10,
        instructions: [
          'Lie down flat. Raise left leg perfectly straight.',
          'Stop at 45-60 degrees.',
          'Lower with control.'
        ]
      }
    ]
  },
  {
    id: 'PT-9932',
    name: 'David Miller',
    age: 67,
    gender: 'Male',
    doctor: 'Dr. Raymond Carver',
    affectedJoint: 'Shoulder (Left)',
    lastVisit: '2026-06-25',
    progress: 100,
    status: 'Completed',
    diagnosis: 'Post-Dislocation Adhesive Capsulitis (Frozen Shoulder)',
    onsetDate: '2026-02-15',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
    romHistory: [
      { date: 'Mar 01', angle: 60, targetAngle: 150, painLevel: 8 },
      { date: 'Mar 25', angle: 85, targetAngle: 150, painLevel: 6 },
      { date: 'Apr 20', angle: 110, targetAngle: 150, painLevel: 4 },
      { date: 'May 18', angle: 132, targetAngle: 150, painLevel: 2 },
      { date: 'Jun 10', angle: 145, targetAngle: 150, painLevel: 1 },
      { date: 'Jun 25', angle: 150, targetAngle: 150, painLevel: 0 },
    ],
    painHistory: [
      { date: 'Mar 01', score: 8 },
      { date: 'Mar 25', score: 6 },
      { date: 'Apr 20', score: 4 },
      { date: 'May 18', score: 2 },
      { date: 'Jun 10', score: 1 },
      { date: 'Jun 25', score: 0 },
    ],
    sessions: [
      {
        id: 'S-190',
        date: '2026-06-25',
        exerciseName: 'Shoulder Flexion',
        duration: 360,
        repsCompleted: 10,
        repsTarget: 10,
        maxAngle: 150,
        minAngle: 5,
        rom: 145,
        qualityScore: 98,
        painLevel: 0,
        clinicianNotes: 'Discharged from clinical therapy. Patient has fully restored functional range of motion in the left shoulder. Recommended active gym routines.'
      }
    ],
    assignedExercises: []
  }
];
