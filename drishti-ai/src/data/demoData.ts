import type { DemoSampleScenario, RouteStepItem } from '../types/drishti';

export const HERO_COMPANION_IMAGE = '/src/assets/images/hero_drishti_companion_1798217661681.jpg';
export const ACCESSIBILITY_LIFESTYLE_IMAGE =
  '/src/assets/images/accessibility_lifestyle_1798217665245.jpg';

export const DEMO_SCENARIOS: DemoSampleScenario[] = [
  {
    id: 'demo-room',
    category: 'vision',
    title: 'Living & Dining Room',
    shortLabel: 'Room Scene',
    imageUrl: '/src/assets/images/feature_vision_room_1798217661532.jpg',
    alt: 'A sunlit room with a light oak wooden table in front, a clear water bottle on the left side of the table, a wooden chair on the right, and an open white doorway behind.',
    visionResult: {
      summary:
        'There is a wooden table in front of you. A chair is positioned on the right side, and a door is visible behind the table.',
      detailedDescription:
        'Directly in front of you stands a solid light oak wooden table at waist height. On the left side of the table rests a clear reusable water bottle next to a folded linen napkin and a small ceramic cup. A wooden armchair is positioned on the right side of the table facing inward. Behind the table is an open white doorway leading into a bright sunlit hallway.',
      objects: [
        'Wooden table',
        'Water bottle',
        'Wooden chair',
        'Ceramic cup',
        'Folded napkin',
        'Open doorway',
        'Woven rug',
        'Window curtains',
      ],
      spatialLayout:
        'Center foreground: wooden table. Slightly left on tabletop: clear water bottle and cup. Right side: wooden chair close to the edge. Background: open white door leading straight into a hallway.',
      hazards: ['Mind the wooden chair pulled slightly out on your right before stepping forward.'],
      source: 'demo',
      timestamp: Date.now(),
    },
    suggestedQuestions: [
      'What is in front of me?',
      'Where is the bottle?',
      'Are there any obstacles to my right?',
      'Is the doorway open?',
    ],
    qaResponses: [
      {
        keywords: ['front', 'ahead', 'see', 'describe'],
        answer:
          'There is a wooden table in front of you with a clear water bottle on it, a chair to your right, and an open white doorway behind the table.',
      },
      {
        keywords: ['bottle', 'water', 'drink'],
        answer: 'I can see a clear water bottle on the wooden table, slightly to your left.',
      },
      {
        keywords: ['chair', 'right', 'obstacle', 'seat'],
        answer:
          'A wooden armchair is positioned on the right side of the table. Leave a small step of clearance to the right as you pass.',
      },
      {
        keywords: ['door', 'doorway', 'exit', 'hallway', 'open'],
        answer:
          'Yes, the white doorway behind the table is fully open and leads straight into a bright hallway.',
      },
      {
        keywords: ['cup', 'mug', 'napkin', 'cloth'],
        answer:
          'There is a small light ceramic cup and a folded linen napkin on the far left side of the table beside the water bottle.',
      },
    ],
    defaultFallbackAnswer:
      'In this sample room scene, you have a wooden table straight ahead, a clear water bottle slightly left on the table, a wooden chair on your right, and an open doorway behind the table.',
  },
  {
    id: 'demo-street',
    category: 'street',
    title: 'Pedestrian Crosswalk & Bus Stop',
    shortLabel: 'Street Crossing',
    imageUrl: '/src/assets/images/sample_street_crossing_1798217662693.jpg',
    alt: 'A daylight city crosswalk with yellow tactile paving at the curb, white zebra stripes across the road, a green pedestrian signal, a bakery storefront ahead, and a blue bus shelter on the right.',
    visionResult: {
      summary:
        'You are standing at yellow tactile paving facing a zebra crosswalk across a quiet street. The pedestrian signal shows green, with a bakery directly ahead and a bus shelter on the right.',
      detailedDescription:
        'Directly at your feet are yellow tactile paving tiles marking the curb edge. Straight ahead, white zebra stripes cross a two-lane street to a matching tactile landing. Across the street sits a pedestrian signal pole currently showing a green walk figure, though you should always listen for traffic and rely on your cane before stepping off the curb. Ahead stands The Daily Bread Bakery, and a blue bus stop shelter is located to your right along the far sidewalk.',
      objects: [
        'Yellow tactile paving',
        'Zebra crosswalk',
        'Pedestrian signal light',
        'Bakery storefront',
        'Bus stop shelter',
        'Sidewalk curb',
        'Trees',
        'Oncoming pedestrian',
      ],
      spatialLayout:
        'Foreground underfoot: yellow tactile curb tiles. Straight ahead: crosswalk stripes and signal pole. Across center: bakery entrance. Far right: blue bus shelter.',
      hazards: [
        'Active roadway ahead—never rely solely on a camera image to decide when it is safe to cross.',
        'One pedestrian is walking toward you along the crosswalk.',
      ],
      source: 'demo',
      timestamp: Date.now(),
    },
    suggestedQuestions: [
      'What is across the street?',
      'Where is the bus stop?',
      'Is there tactile paving?',
      'Are there people nearby?',
    ],
    qaResponses: [
      {
        keywords: ['across', 'bakery', 'shop', 'store', 'front', 'ahead'],
        answer:
          'Directly across the crosswalk is a storefront named The Daily Bread Bakery, with a pedestrian signal pole just to the left of its entrance.',
      },
      {
        keywords: ['bus', 'stop', 'shelter', 'right'],
        answer:
          'There is a blue bus stop shelter across the street on your right side, past the bakery entrance.',
      },
      {
        keywords: ['tactile', 'paving', 'curb', 'yellow', 'tiles', 'ground'],
        answer:
          'Yes, bright yellow tactile paving tiles run right across the curb edge directly in front of you.',
      },
      {
        keywords: ['people', 'person', 'pedestrian', 'someone'],
        answer:
          'One person is walking toward you from the far side of the crosswalk, and two pedestrians are farther down the left sidewalk.',
      },
    ],
    defaultFallbackAnswer:
      'In this sample street scene, yellow tactile tiles mark the curb in front of a zebra crosswalk leading toward The Daily Bread Bakery, with a blue bus stop shelter on the far right.',
  },
  {
    id: 'demo-kitchen',
    category: 'vision',
    title: 'Kitchen Countertop',
    shortLabel: 'Kitchen Counter',
    imageUrl: '/src/assets/images/sample_kitchen_counter_1798217662164.jpg',
    alt: 'A clean marble kitchen counter with a white electric kettle on the left, a navy blue ceramic coffee mug in the center, a bowl of four green apples on the right, and a folded beige linen towel beside it.',
    visionResult: {
      summary:
        'A bright marble kitchen counter is in front of you with a white electric kettle on the left, a navy coffee mug in the center, and a bowl of four green apples to the right.',
      detailedDescription:
        'Along the pale marble countertop directly ahead: a matte white gooseneck electric kettle rests on its power base on the left near the window. Right in the center sits a dark blue ceramic coffee mug on a wooden coaster with light steam rising. Slightly to the right is a speckled white bowl containing four green apples. A folded beige linen towel rests to the far right corner.',
      objects: [
        'White electric kettle',
        'Navy coffee mug',
        'Wooden coaster',
        'Bowl of green apples',
        'Folded linen towel',
        'Potted plant',
        'Wooden spoons',
        'Cutting board',
      ],
      spatialLayout:
        'Left side: white electric kettle and window plant. Center foreground: steaming navy mug. Right side: white bowl with four green apples and folded towel.',
      hazards: ['The mug in the center appears warm—approach carefully to avoid spilling hot liquid.'],
      source: 'demo',
      timestamp: Date.now(),
    },
    suggestedQuestions: [
      'Where is the coffee mug?',
      'How many apples are in the bowl?',
      'Where is the kettle?',
      'Is anything hot?',
    ],
    qaResponses: [
      {
        keywords: ['mug', 'coffee', 'cup', 'center'],
        answer:
          'The dark blue ceramic coffee mug is directly in the center of the counter, resting on a wooden coaster.',
      },
      {
        keywords: ['apple', 'fruit', 'bowl', 'many'],
        answer:
          'There are four green apples inside a white bowl positioned slightly to the right of the coffee mug.',
      },
      {
        keywords: ['kettle', 'water', 'left', 'pour'],
        answer:
          'The white electric gooseneck kettle sits on the left side of the countertop next to the window.',
      },
      {
        keywords: ['hot', 'warm', 'steam', 'hazard'],
        answer:
          'Light steam is rising from the coffee mug in the center, so handle it cautiously as it may be hot.',
      },
    ],
    defaultFallbackAnswer:
      'In this sample kitchen scene, you have a white kettle on the left, a navy coffee mug in the center, a bowl with four green apples to your right, and a folded linen towel beside the bowl.',
  },
  {
    id: 'demo-ocr',
    category: 'ocr',
    title: 'Pharmacy Label & Appointment Card',
    shortLabel: 'Medicine Card',
    imageUrl: '/src/assets/images/sample_ocr_document_1798217663436.jpg',
    alt: 'A printed white card from City Care Pharmacy showing Vitamin D3 1000 IU directions, two refills remaining, and a doctor visit scheduled for Friday at 10:30 AM.',
    visionResult: {
      summary:
        'A printed white pharmacy instruction card resting on a slate-blue desk surface with clear dark navy text.',
      detailedDescription:
        'Centered overhead is a matte white card from City Care Pharmacy listing medication directions for Vitamin D3 1000 IU, refill count, and an upcoming doctor appointment time.',
      objects: ['Pharmacy label card', 'Notebook corner', 'Slate-blue desk'],
      spatialLayout: 'Centered flat document occupying most of the frame with even daylight lighting.',
      hazards: [],
      source: 'demo',
      timestamp: Date.now(),
    },
    ocrResult: {
      extractedText:
        'CITY CARE PHARMACY\nVitamin D3 1000 IU\nDirections: Take one tablet daily with morning meal.\nRefills Remaining: 2\nDoctor Visit: Friday 10:30 AM',
      spokenSummary:
        'City Care Pharmacy. Vitamin D3, 1000 I U. Directions: Take one tablet daily with morning meal. Refills remaining: 2. Doctor visit: Friday at 10:30 A M.',
      detectedLanguage: 'English',
      targetLanguage: 'English',
      source: 'demo',
      timestamp: Date.now(),
    },
    suggestedQuestions: [
      'What are the dosage directions?',
      'When is the doctor visit?',
      'How many refills are left?',
    ],
    qaResponses: [
      {
        keywords: ['direction', 'dosage', 'take', 'how', 'tablet'],
        answer: 'The card says: Take one tablet of Vitamin D3 1000 IU daily with a morning meal.',
      },
      {
        keywords: ['doctor', 'visit', 'appointment', 'when', 'time'],
        answer: 'Your doctor visit is listed for Friday at 10:30 AM.',
      },
      {
        keywords: ['refill', 'left', 'remaining'],
        answer: 'There are 2 refills remaining.',
      },
    ],
    defaultFallbackAnswer:
      'This sample card from City Care Pharmacy lists Vitamin D3 1000 IU, one tablet daily with a morning meal, 2 refills remaining, and a doctor visit on Friday at 10:30 AM.',
  },
];

export const DEMO_ROUTE_TITLE = 'Sample Demo Walk: Civic Center to City Library';

export const DEMO_ROUTE_STEPS: RouteStepItem[] = [
  {
    instruction: 'Walk north along Oak Street sidewalk keeping the building wall on your right.',
    distanceMeters: 120,
    durationSeconds: 95,
    maneuver: 'STRAIGHT',
    landmarkNote: 'Sample note: Tactile paving marks the curb before Elm Avenue.',
  },
  {
    instruction: 'At Elm Avenue, use the audible pedestrian crossing to head straight across.',
    distanceMeters: 20,
    durationSeconds: 25,
    maneuver: 'STRAIGHT',
    landmarkNote: 'Sample note: Coffee shop awning sits on the far-left corner.',
  },
  {
    instruction: 'Turn right onto Elm Avenue and continue past the bus stop shelter.',
    distanceMeters: 180,
    durationSeconds: 145,
    maneuver: 'TURN_RIGHT',
    landmarkNote: 'Sample note: Bus shelter benches are positioned toward your left curb edge.',
  },
  {
    instruction: 'Turn left into the paved courtyard of City Library; the main ramp entrance is straight ahead.',
    distanceMeters: 60,
    durationSeconds: 50,
    maneuver: 'TURN_LEFT',
    landmarkNote: 'Sample note: Automatic glass doors ahead with handrail on the right.',
  },
];

export const DEMO_NOTIFICATIONS = [
  {
    id: 'notif-1',
    sender: 'DRISHTI AI Sample Calendar',
    time: '9:00 AM',
    text: 'Sample reminder: Accessibility demo presentation starts in 15 minutes in Hall B.',
  },
  {
    id: 'notif-2',
    sender: 'DRISHTI AI Sample Health Note',
    time: '8:30 AM',
    text: 'Sample note: Morning medication reminder for Vitamin D3 1000 IU.',
  },
  {
    id: 'notif-3',
    sender: 'DRISHTI AI Sample Transit Tip',
    time: '8:10 AM',
    text: 'Sample update: Route 14 bus runs every 12 minutes at Oak Avenue Stop.',
  },
];

export function matchDemoAnswer(scenario: DemoSampleScenario, question: string): string {
  const q = question.toLowerCase();
  for (const item of scenario.qaResponses) {
    if (item.keywords.some((kw) => q.includes(kw))) {
      return item.answer;
    }
  }
  return scenario.defaultFallbackAnswer;
}
