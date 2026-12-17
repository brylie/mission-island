import { source } from '../../../storylines/source.ts'

// Personal remarks and island-wide remarks share the same picker.
export const maraRemarks = source.remarks.filter((line) => line.resident === 'mara')
export const inesRemarks = source.remarks.filter((line) => line.resident === 'ines')
export const bramRemarks = source.remarks.filter((line) => line.resident === 'bram')
export const wrenRemarks = source.remarks.filter((line) => line.resident === 'wren')
export const toveRemarks = source.remarks.filter((line) => line.resident === 'tove')
export const kitRemarks = source.remarks.filter((line) => line.resident === 'kit')
