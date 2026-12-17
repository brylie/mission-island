import { portraitStage } from '../assets/recipes/workbench-crew-study.ts'
import { appearanceParts, readAppearance, type CrewAppearance } from '../crew-appearance.ts'
import { expressionNames, readExpression, type FaceExpression } from '../assets/crew-expression.ts'
import type { Values } from './subject'

export const portraitFeatures = ['brows', 'eyes', 'mouth', 'nose', 'face', 'ears', 'details', 'iris', 'hair', 'hairColor', 'whiskers', 'glasses'] as const
export const portraitAngles = { front: 'Front', quarter: 'Three-quarter', profile: 'Profile' }
type Angle = keyof typeof portraitAngles

interface Portrait {
  label: string
  appearance: CrewAppearance
  expression: FaceExpression
  view: Angle
}

// Use the original camera framing, not the current zoom. The smaller
// rigs track the viewport on resize, yet zooming magnifies all three.
export function distanceScales(width: number, height: number) {
  const d = portraitStage.distances
  const head = d.nominalHead * Math.min(height, width / d.aspect)
  const talking = Math.min(d.maxScale, d.talking / head)
  return [1, talking, talking * d.walking / d.talking]
}

export function portraitLineup(source: CrewAppearance, values: Values): Portrait[] {
  const expression = readExpression(values.expression)
  const view = values.view === 'quarter' || values.view === 'profile' ? values.view : 'front'
  const changes = Object.fromEntries([...portraitFeatures, 'skin']
    .filter((key) => values[key] && values[key] !== 'original')
    .map((key) => [key, values[key]]))
  const appearance = readAppearance({ ...source, ...changes })
  const selected: Portrait = { label: expressionNames[expression], appearance, expression, view }
  if (values.compare === 'distances') return ['Close', 'Talking', 'Walking'].map((label) => ({ ...selected, label }))
  if (values.compare === 'angles') {
    return (Object.keys(portraitAngles) as Angle[]).map((angle) => ({ ...selected, label: portraitAngles[angle], view: angle }))
  }
  if (values.compare === 'expression') {
    const poses: FaceExpression[] = [expression === 'rest' ? 'curious' : 'rest', expression, expression === 'focus' ? 'surprise' : 'focus']
    return poses.map((pose) => ({ ...selected, expression: pose, label: expressionNames[pose] }))
  }
  const feature = portraitFeatures.find((key) => key === values.compare)
  if (!feature) return [selected]

  // Neighboring choices wrap around the same ordered list as the wardrobe.
  const choices = Object.entries(appearanceParts[feature].choices)
  const index = Math.max(0, choices.findIndex(([value]) => value === (appearance[feature] ?? (feature === 'ears' ? 'regular' : undefined))))
  return [-1, 0, 1].map((step) => {
    const [option, label] = choices[(index + step + choices.length) % choices.length]
    return { ...selected, label, appearance: { ...appearance, [feature]: option } }
  })
}
