import { kit } from './kit.ts'
import type { ResidentDefinition } from '../../../residents/definition.ts'
import { bram } from './bram.ts'
import { ines } from './ines.ts'
import { mara } from './mara.ts'
import { tove } from './tove.ts'
import { wren } from './wren.ts'

// Juniper Island's residents. Order is stable: the index is each resident's interaction subject.
// Records are saved by id, so a new resident can be added anywhere without a save migration.
export const nativeResidents: readonly ResidentDefinition[] = [mara, wren, ines, bram, tove, kit]
