// Pearl-bordered fritillary model for the animal kit (docs/craft/animal-kit.md). Metres; +z forward, +y up.
// A mirrored joint is authored for the animal's right side (+x) and built on both.
// It has no kit legs: it rests on its body, and its wings are its only moving parts.
export const pearlBorderedFritillaryModel = {
  name: 'Pearl-bordered fritillary',
  size: 'Wings 0.044 m across',
  lengthM: 0.05,
  segments: 6,
  paint: { orange: '#cf6d1e', black: '#1d1510', under: '#e0b25c', band: '#c4572a', pearl: '#f3f0e6', body: '#33271d', fur: '#8c6a3a' },
  joints: {
    body: {
      pivot: [0, 0.004, 0],
      shapes: [
        { kind: 'ellipsoid', paint: 'fur', at: [0, 0, 0.001], size: [0.0036, 0.0036, 0.0065] },
        { kind: 'ellipsoid', paint: 'body', at: [0, -0.0003, -0.006], size: [0.0026, 0.0026, 0.009] },
        { kind: 'ellipsoid', paint: 'body', at: [0, 0.0003, 0.005], size: [0.0026, 0.0026, 0.0026] },
        // Antennae, each ending in a club.
        { kind: 'cone', paint: 'body', at: [0.0018, 0.0012, 0.009], top: 0.00018, bottom: 0.00018, height: 0.0075, sides: 3, tilt: [1.35, 0.3, 0], bothSides: true },
        { kind: 'ellipsoid', paint: 'body', at: [0.0029, 0.002, 0.0126], size: [0.0009, 0.0009, 0.0016], bothSides: true },
      ],
    },
    // Fore and hind wing move as one. The upper side is orange chequered with black; the underside of the
    // hind wing carries the row of silver "pearls" along its edge that gives the butterfly its name.
    wing: {
      parent: 'body',
      pivot: [0.0012, 0.0008, 0.001],
      mirrored: true,
      shapes: [
        { kind: 'fan', paint: 'orange', points: [[0, 0, 0.004], [0.006, 0, 0.0095], [0.013, 0, 0.0128], [0.0185, 0, 0.0128], [0.021, 0, 0.0105], [0.0205, 0, 0.006], [0.0185, 0, 0.0015], [0.0145, 0, -0.0015], [0.007, 0, -0.002], [0, 0, -0.002]] },
        { kind: 'fan', paint: 'orange', points: [[0, -0.0002, -0.001], [0.007, -0.0002, -0.0008], [0.0145, -0.0002, -0.001], [0.0175, -0.0002, -0.004], [0.016, -0.0002, -0.0095], [0.0135, -0.0002, -0.0135], [0.009, -0.0002, -0.016], [0.0045, -0.0002, -0.0155], [0.001, -0.0002, -0.012], [0, -0.0002, -0.007]] },
        { kind: 'fan', paint: 'under', points: [[0, -0.0005, 0.004], [0.006, -0.0005, 0.0095], [0.013, -0.0005, 0.0128], [0.0185, -0.0005, 0.0128], [0.021, -0.0005, 0.0105], [0.0205, -0.0005, 0.006], [0.0185, -0.0005, 0.0015], [0.0145, -0.0005, -0.0015], [0.007, -0.0005, -0.002], [0, -0.0005, -0.002]] },
        { kind: 'fan', paint: 'under', points: [[0, -0.0007, -0.001], [0.007, -0.0007, -0.0008], [0.0145, -0.0007, -0.001], [0.0175, -0.0007, -0.004], [0.016, -0.0007, -0.0095], [0.0135, -0.0007, -0.0135], [0.009, -0.0007, -0.016], [0.0045, -0.0007, -0.0155], [0.001, -0.0007, -0.012], [0, -0.0007, -0.007]] },
        // A dark edge shows round each wing.
        { kind: 'fan', paint: 'black', points: [[0, -0.00025, 0.004], [0.00547, -0.00025, 0.0101], [0.01329, -0.00025, 0.01355], [0.01909, -0.00025, 0.01334], [0.02172, -0.00025, 0.01086], [0.0213, -0.00025, 0.00608], [0.01924, -0.00025, 0.0012], [0.01496, -0.00025, -0.00216], [0.00668, -0.00025, -0.00274], [0, -0.00025, -0.002]] },
        { kind: 'fan', paint: 'black', points: [[0, -0.00045, -0.001], [0.00689, -0.00045, -1e-05], [0.01504, -0.00045, -0.00041], [0.01824, -0.00045, -0.00369], [0.01679, -0.00045, -0.00965], [0.01407, -0.00045, -0.01407], [0.0091, -0.00045, -0.01679], [0.00416, -0.00045, -0.01622], [0.00031, -0.00045, -0.0124], [0, -0.00045, -0.007]] },
        // Fore wing: bars across the cell, a zigzag band, a row of round dots, and dark marks along the edge.
        { kind: 'ellipsoid', paint: 'black', at: [0.0045, 0.0003, 0.0042], size: [0.001, 0.0005, 0.0028] },
        { kind: 'ellipsoid', paint: 'black', at: [0.006, 0.0003, 0.0074], size: [0.001, 0.0005, 0.0028] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0085, 0.0003, 0.0092], size: [0.001, 0.0005, 0.0028] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0128, 0.0003, 0.0102], size: [0.0012, 0.0005, 0.0026] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0122, 0.0003, 0.0072], size: [0.0012, 0.0005, 0.0026] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0112, 0.0003, 0.0045], size: [0.0012, 0.0005, 0.0026] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0098, 0.0003, 0.0018], size: [0.0012, 0.0005, 0.0026] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0168, 0.0003, 0.0098], size: [0.0013, 0.0005, 0.0013] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0166, 0.0003, 0.0072], size: [0.0013, 0.0005, 0.0013] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0158, 0.0003, 0.0047], size: [0.0013, 0.0005, 0.0013] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0145, 0.0003, 0.0024], size: [0.0013, 0.0005, 0.0013] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0125, 0.0003, 0.0006], size: [0.0013, 0.0005, 0.0013] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0198, 0.0003, 0.0095], size: [0.0012, 0.0005, 0.0019] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0196, 0.0003, 0.0068], size: [0.0012, 0.0005, 0.0019] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0186, 0.0003, 0.0042], size: [0.0012, 0.0005, 0.0019] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0172, 0.0003, 0.0018], size: [0.0012, 0.0005, 0.0019] },
        { kind: 'ellipsoid', paint: 'black', at: [0.015, 0.0003, -0.0002], size: [0.0012, 0.0005, 0.0019] },
        // Hind wing: the same rows, with a few marks in the middle.
        { kind: 'ellipsoid', paint: 'black', at: [0.0085, 0.0001, -0.0045], size: [0.0018, 0.0005, 0.001] },
        { kind: 'ellipsoid', paint: 'black', at: [0.006, 0.0001, -0.007], size: [0.0018, 0.0005, 0.001] },
        { kind: 'ellipsoid', paint: 'black', at: [0.009, 0.0001, -0.0078], size: [0.0018, 0.0005, 0.001] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0125, 0.0001, -0.0055], size: [0.0013, 0.0005, 0.0013] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0125, 0.0001, -0.0085], size: [0.0013, 0.0005, 0.0013] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0108, 0.0001, -0.0112], size: [0.0013, 0.0005, 0.0013] },
        { kind: 'ellipsoid', paint: 'black', at: [0.008, 0.0001, -0.0125], size: [0.0013, 0.0005, 0.0013] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0048, 0.0001, -0.012], size: [0.0013, 0.0005, 0.0013] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0152, 0.0001, -0.0058], size: [0.0016, 0.0005, 0.0016] },
        { kind: 'ellipsoid', paint: 'black', at: [0.0151, 0.0001, -0.009], size: [0.0016, 0.0005, 0.0016] },
        { kind: 'ellipsoid', paint: 'black', at: [0.013, 0.0001, -0.0125], size: [0.0016, 0.0005, 0.0016] },
        { kind: 'ellipsoid', paint: 'black', at: [0.009, 0.0001, -0.0148], size: [0.0016, 0.0005, 0.0016] },
        { kind: 'ellipsoid', paint: 'black', at: [0.005, 0.0001, -0.0144], size: [0.0016, 0.0005, 0.0016] },
        // Underneath, the hind wing is yellow with red-brown patches.
        { kind: 'ellipsoid', paint: 'band', at: [0.004, -0.001, -0.004], size: [0.004, 0.0005, 0.003] },
        { kind: 'ellipsoid', paint: 'band', at: [0.0105, -0.001, -0.005], size: [0.0036, 0.0005, 0.003] },
        { kind: 'ellipsoid', paint: 'band', at: [0.0112, -0.001, -0.0098], size: [0.003, 0.0005, 0.003] },
        { kind: 'ellipsoid', paint: 'band', at: [0.0062, -0.001, -0.011], size: [0.0034, 0.0005, 0.003] },
        // The pearls: seven along the hind wing's edge in life, five here, and one in the middle of the wing.
        { kind: 'ellipsoid', paint: 'pearl', at: [0.0152, -0.001, -0.0062], size: [0.002, 0.0005, 0.0022] },
        { kind: 'ellipsoid', paint: 'pearl', at: [0.0148, -0.001, -0.0095], size: [0.002, 0.0005, 0.0022] },
        { kind: 'ellipsoid', paint: 'pearl', at: [0.0126, -0.001, -0.0128], size: [0.002, 0.0005, 0.0022] },
        { kind: 'ellipsoid', paint: 'pearl', at: [0.0088, -0.001, -0.0148], size: [0.002, 0.0005, 0.0022] },
        { kind: 'ellipsoid', paint: 'pearl', at: [0.0048, -0.001, -0.0144], size: [0.002, 0.0005, 0.0022] },
        { kind: 'ellipsoid', paint: 'pearl', at: [0.0065, -0.001, -0.0065], size: [0.0026, 0.0005, 0.002] },
      ],
    },
  },
  legs: {},
} as const
