import { CameraToolBase } from './CameraToolBase';

export function TransportAssistant() {
  return (
    <CameraToolBase
      mode="transport"
      title="Public Transport Assistant"
      subtitle="Read bus numbers, destination boards, and platform signs."
      actionLabel="Read Transport Sign"
      queryLabel="Optional Route or Stop Filter"
      queryPlaceholder="e.g., Bus 42 or Platform 3"
      demoSample={{
        label: 'Preview Sample Bus Sign',
        result: {
          headline: 'Route 219 — Central Station',
          spokenSummary:
            'The sign reads Bus 219 going to Central Railway Station via City Hospital. Boarding is at Platform 4. Estimated arrival shown is in 6 minutes.',
          details: [
            'Bus Number: 219 Express',
            'Destination: Central Railway Station',
            'Platform: 4 (Bays B & C)',
            'Next departure: 6 minutes',
          ],
          confidence: 'high',
          found: true,
          uncertaintyNote: '',
          warnings: ['Confirm bus number verbally with the driver or fellow passengers before boarding.'],
        },
      }}
    />
  );
}

export function ApplianceAssistant() {
  return (
    <CameraToolBase
      mode="appliance"
      title="Appliance Assistant"
      subtitle="Understand buttons, dials, controls, and warning labels."
      actionLabel="Explain Appliance Panel"
      queryLabel="Optional Question"
      queryPlaceholder="e.g., Which button starts a 1-minute reheat?"
      quickQueries={['Where is the start button?', 'Read warning labels', 'Explain dial settings']}
      demoSample={{
        label: 'Preview Sample Microwave Panel',
        result: {
          headline: 'Microwave Control Panel',
          spokenSummary:
            'This is a microwave front panel. At the top is a digital time display. The right column has quick preset buttons for Reheat and Defrost. At the bottom right is the large Start / +30s button, and to its left is Stop / Cancel.',
          details: [
            'Top center: LED digital timer',
            'Middle rows: Power Level, Defrost, Reheat presets',
            'Bottom left: Stop / Clear button',
            'Bottom right: Start / +30 Seconds button',
          ],
          confidence: 'high',
          found: true,
          uncertaintyNote: '',
          warnings: ['Avoid placing metal foil or sealed containers inside the microwave.'],
        },
      }}
    />
  );
}

export function FindMyObject() {
  return (
    <CameraToolBase
      mode="find-object"
      title="Find My Object"
      subtitle="Ask where your everyday items are relative to the camera."
      actionLabel="Find Object in Photo"
      queryLabel="What Are You Looking For?"
      queryPlaceholder="e.g., keys, glasses, water bottle, wallet"
      defaultQuery="keys"
      quickQueries={['keys', 'glasses', 'water bottle', 'phone', 'wallet']}
      demoSample={{
        label: 'Preview Sample Object Search',
        result: {
          headline: 'Keys Spotted — Front Left',
          spokenSummary:
            'I found a set of keys resting near the front-left edge of the wooden table, about an arm’s length ahead and slightly beside a ceramic mug.',
          details: [
            'Item: Silver key ring with dark fob',
            'Position: Front left corner of table',
            'Reference object: Right next to a white mug',
          ],
          confidence: 'medium',
          found: true,
          uncertaintyNote: '',
          warnings: [],
        },
      }}
    />
  );
}

export function ClothingAssistant() {
  return (
    <CameraToolBase
      mode="clothing"
      title="Colour & Clothing Assistant"
      subtitle="Identify colours, patterns, and compare matching outfits."
      actionLabel="Describe & Match Outfit"
      queryLabel="Optional Styling Goal"
      queryPlaceholder="e.g., Does this shirt suit navy trousers for an interview?"
      quickQueries={['Identify colour & pattern', 'Formal match advice', 'Casual outfit ideas']}
      allowSecondImage
      secondImageLabel="Add Second Item to Compare Outfits"
      demoSample={{
        label: 'Preview Sample Outfit Description',
        result: {
          headline: 'Sky Blue Solid Cotton Shirt',
          spokenSummary:
            'This is a light sky-blue button-down shirt with a smooth, solid pattern. It pairs cleanly with dark navy trousers, charcoal pants, or beige chinos.',
          details: [
            'Colour: Light sky blue',
            'Pattern: Solid (no stripes or checks)',
            'Suggested pairings: Navy trousers, dark jeans, tan belt',
          ],
          confidence: 'high',
          found: true,
          uncertaintyNote: 'Colour shades can vary under warm indoor lighting.',
          warnings: [],
        },
      }}
    />
  );
}

export function ProductIdentifier() {
  return (
    <CameraToolBase
      mode="product"
      title="Product Identifier"
      subtitle="Scan names, ingredients, expiry dates, and barcodes."
      actionLabel="Scan Product Details"
      enableBarcodeScan
      saveToHistoryType="ocr"
      queryLabel="Optional Check (e.g., allergen)"
      queryPlaceholder="e.g., Does this contain peanuts or milk?"
      quickQueries={['Read expiry date', 'Check allergens', 'Read ingredients']}
      demoSample={{
        label: 'Preview Sample Product Label',
        result: {
          headline: 'Whole Grain Oat Cereal · 500 g',
          spokenSummary:
            'This box reads Whole Grain Oat Cereal, 500 grams. Visible best-before date is October 2027. Contains oats and may contain traces of tree nuts.',
          details: [
            'Product: Whole Grain Oat Cereal',
            'Net weight: 500 g',
            'Ingredients: Rolled oats, cane sugar, sea salt',
            'Allergen note: May contain tree nuts',
            'Best before: 10/2027',
          ],
          confidence: 'high',
          found: true,
          uncertaintyNote: '',
          warnings: ['Always verify allergy warnings with the store or a trusted person if uncertain.'],
        },
      }}
    />
  );
}

export function CurrencyRecognition() {
  return (
    <CameraToolBase
      mode="currency"
      title="Currency Recognition"
      subtitle="Identify Indian Rupee (₹) notes with clear uncertainty checks."
      actionLabel="Identify Currency Notes"
      safetyBanner="Banknote lighting, folding, or partial views can affect accuracy. Always verify high-value cash using tactile marks, the RBI MANI app, or a trusted person."
      demoSample={{
        label: 'Preview Sample ₹500 & ₹100 Scan',
        result: {
          headline: 'Two Notes Detected · ₹600 Total (Sample)',
          spokenSummary:
            'This sample shows one stone-grey 500 rupee note on the left and one lavender 100 rupee note on the right, for an estimated total of 600 rupees. Please double-check physical note size and tactile marks.',
          details: [
            'Left note: ₹500 (Stone grey)',
            'Right note: ₹100 (Lavender)',
            'Sample total: ₹600',
          ],
          confidence: 'medium',
          found: true,
          uncertaintyNote: 'Sample demonstration output. Retake live notes flat under bright light.',
          warnings: ['Verify high-value banknotes before handing them over.'],
        },
      }}
    />
  );
}

export function MedicineReader() {
  return (
    <CameraToolBase
      mode="medicine"
      title="Medicine Reader"
      subtitle="Read medicine names, printed dosages, and expiry dates aloud."
      actionLabel="Read Medicine Label"
      saveToHistoryType="ocr"
      safetyBanner="Medical Safety Warning: AI-extracted medicine information must always be verified with the original packaging, a pharmacist, or your doctor. DRISHTI AI never recommends medication or changes prescribed dosages."
      demoSample={{
        label: 'Preview Sample Medicine Label',
        result: {
          headline: 'Sample Paracetamol 500 mg Card',
          spokenSummary:
            'Sample label reads Paracetamol 500 milligrams. Printed instruction: Take 1 tablet after meals as advised by your doctor. Expiry shown: August 2027. Always verify with your original box or pharmacist.',
          details: [
            'Name: Paracetamol 500 mg (Sample)',
            'Printed directions: Take as directed by physician',
            'Expiry Date: 08/2027',
          ],
          confidence: 'high',
          found: true,
          uncertaintyNote: '',
          warnings: [
            'Do NOT rely solely on AI reading for medication doses.',
            'Verify all details with the original packaging or a healthcare professional.',
          ],
        },
      }}
    />
  );
}
