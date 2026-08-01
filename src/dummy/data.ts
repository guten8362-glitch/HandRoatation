/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Patient, PhysicalExercise, MedicalNotification } from '../types';

export const INITIAL_NOTIFICATIONS: MedicalNotification[] = [
  {
    id: 'n1',
    time: '10 mins ago',
    type: 'alert',
    message: 'ROM limit threshold of 145° reached by Sarah Jenkins during Elbow Flexion.',
    read: false,
    patientId: 'PT-8891',
  },
  {
    id: 'n2',
    time: '1 hour ago',
    type: 'warning',
    message: 'System tracking optimization required for better visibility.',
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



export const PHYSICAL_EXERCISES: PhysicalExercise[] = [
  {
    id: 'EX-ANK-PUMP',
    name: 'Ankle Up and Down',
    joint: 'Ankle Joint',
    description: 'Moving the foot up (dorsiflexion) and down (plantarflexion) to improve ankle mobility and blood circulation.',
    targetAngle: 140,
    reps: 15,
    difficulty: 'Beginner',
    category: 'Ankle',
    instructions: [
      'Sit comfortably in a chair with your feet resting flat on the ground.',
      'Slowly point your toes downward as far as you can (plantarflexion).',
      'Then pull your toes back up toward your shin as far as comfortable (dorsiflexion).',
      'Return to the flat-foot resting position.'
    ],
    precautions: [
      'Keep your heel on the ground if possible, or pivot from the heel.',
      'Do not move your knee; keep the motion strictly at the ankle.'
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
    id: 'EX-NECK-FLEX',
    name: 'Neck Flex',
    joint: 'Neck Joint',
    description: 'Bending the head forward toward the chest. Important for reading and looking down safely.',
    targetAngle: 60,
    reps: 10,
    difficulty: 'Beginner',
    category: 'Neck',
    instructions: [
      'Sit comfortably with your back straight and shoulders relaxed.',
      'Slowly tuck your chin and bend your head forward toward your chest.',
      'Hold the stretch at the bottom for 2 seconds.',
      'Slowly return your head to the neutral upright position.'
    ],
    precautions: [
      'Do not force the neck if you feel sharp pain.',
      'Keep your shoulders down; do not shrug them up to meet your head.'
    ]
  },
  {
    id: 'EX-KNE-FLEX',
    name: 'Knee Flexion',
    joint: 'Knee Joint',
    description: 'Raising the knee up towards the hip level while standing, bending the knee to 90 degrees.',
    targetAngle: 90,
    reps: 15,
    difficulty: 'Intermediate',
    category: 'Knee',
    instructions: [
      'Stand up straight with your feet shoulder-width apart.',
      'Slowly raise one knee up in front of you until your thigh is parallel to the floor.',
      'Allow your lower leg and foot to hang straight down naturally from the knee.',
      'Slowly lower your leg back to the starting position.'
    ],
    precautions: [
      'Do not lean back or lean forward as you raise your knee.',
      'Keep your standing leg straight.'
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
    affectedJoint: 'Elbow (Right)',
    lastVisit: '2026-07-02',
    progress: 68,
    status: 'Active',
    diagnosis: 'Elbow Tendinitis',
    onsetDate: '2026-05-12',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
    romHistory: [
      { date: 'May 15', angle: 85, targetAngle: 135, painLevel: 8 },
      { date: 'May 28', angle: 95, targetAngle: 135, painLevel: 7 },
      { date: 'Jun 10', angle: 110, targetAngle: 135, painLevel: 5 },
      { date: 'Jun 22', angle: 125, targetAngle: 135, painLevel: 4 },
      { date: 'Jul 02', angle: 135, targetAngle: 135, painLevel: 2 },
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
        exerciseName: 'Elbow Flexion',
        duration: 480,
        repsCompleted: 10,
        repsTarget: 10,
        maxAngle: 135,
        minAngle: 5,
        rom: 130,
        averageAngle: 125,
        repData: [
          { time: '01:10', angle: 120 },
          { time: '02:05', angle: 122 },
          { time: '03:15', angle: 130 },
          { time: '04:10', angle: 128 },
          { time: '05:00', angle: 125 },
        ],
        qualityScore: 92,
        painLevel: 2,
        clinicianNotes: 'Excellent ROM improvement.'
      }
    ],
    assignedExercises: [
      {
        id: 'EX-ELB-FLEX',
        name: 'Elbow Flexion',
        joint: 'Elbow Joint',
        targetAngle: 135,
        repsTarget: 10,
        instructions: [
          'Bend your elbow.',
          'Hold at peak elevation for 2 seconds.',
          'Bring down under complete eccentric control.'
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
      { date: 'Apr 25', angle: 45, targetAngle: 90, painLevel: 9 },
      { date: 'May 10', angle: 65, targetAngle: 90, painLevel: 8 },
      { date: 'May 25', angle: 85, targetAngle: 90, painLevel: 6 },
      { date: 'Jun 15', angle: 90, targetAngle: 90, painLevel: 4 },
    ],
    painHistory: [
      { date: 'Apr 25', score: 9 },
      { date: 'May 10', score: 8 },
      { date: 'May 25', score: 6 },
      { date: 'Jun 15', score: 4 },
    ],
    sessions: [
      {
        id: 'S-205',
        date: '2026-07-05',
        exerciseName: 'Knee Extension',
        duration: 600,
        repsCompleted: 12,
        repsTarget: 12,
        maxAngle: 90,
        minAngle: 0,
        rom: 90,
        averageAngle: 88,
        repData: [
          { time: '02:10', angle: 88 },
          { time: '04:05', angle: 90 },
          { time: '06:15', angle: 86 },
        ],
        qualityScore: 95,
        painLevel: 2,
        clinicianNotes: 'Exceptional quad contraction. Extension is fully restored.'
      }
    ],
    assignedExercises: [
      {
        id: 'EX-KNE-EXT',
        name: 'Knee Extension',
        joint: 'Knee Joint',
        targetAngle: 90,
        repsTarget: 15,
        instructions: [
          'Sit in high chair and straighten left knee fully.',
          'Hold extension for 2 seconds.',
          'Lower under control.'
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
    diagnosis: 'Lateral Epicondylitis',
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
        averageAngle: 100,
        repData: [
          { time: '01:10', angle: 95 },
          { time: '03:05', angle: 100 },
          { time: '05:15', angle: 105 },
        ],
        qualityScore: 81,
        painLevel: 4,
        clinicianNotes: 'Joint tightness around end extension.'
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
    affectedJoint: 'Neck',
    lastVisit: '2026-07-01',
    progress: 55,
    status: 'Active',
    diagnosis: 'Cervical Strain',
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
        exerciseName: 'Neck Flex',
        duration: 450,
        repsCompleted: 10,
        repsTarget: 10,
        maxAngle: 48,
        minAngle: 0,
        rom: 48,
        averageAngle: 45,
        repData: [
          { time: '01:00', angle: 42 },
          { time: '02:30', angle: 45 },
          { time: '04:15', angle: 48 },
        ],
        qualityScore: 89,
        painLevel: 3,
        clinicianNotes: 'Good neck movement and stretch.'
      }
    ],
    assignedExercises: [
      {
        id: 'EX-NECK-FLEX',
        name: 'Neck Flex',
        category: 'Neck',
        joint: 'Neck Joint',
        targetAngle: 60,
        repsTarget: 10,
        instructions: [
          'Sit down flat. Move head perfectly straight.',
          'Stop at 60 degrees.',
          'Return with control.'
        ]
      }
    ]
  }
];
