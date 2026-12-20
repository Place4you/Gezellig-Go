import { z } from 'zod'

export const registerSchema = z.enum(['formal', 'informal', 'neutral'])
export const speakerSchema = z.enum(['learner', 'local'])
export const itemStatusSchema = z.enum(['draft', 'reviewed'])

export const itemSchema = z
  .strictObject({
    id: z.string().min(1),
    nl: z.string().min(1),
    en: z.string().min(1),
    register: registerSchema,
    critical: z.boolean(),
    speaker: speakerSchema,
    pronunciationTip: z.string().min(1),
    audio: z.string().min(1),
    audioSlow: z.string().min(1),
    status: itemStatusSchema,
    reviewer: z.string().min(1).optional(),
  })
  .refine((item) => item.status !== 'reviewed' || item.reviewer !== undefined, {
    message: 'reviewed items need a reviewer',
    path: ['reviewer'],
  })

export type Item = z.infer<typeof itemSchema>

export const drillSchema = z.strictObject({
  id: z.string().min(1),
  // T23 narrows this to the three real drill types.
  type: z.string().min(1),
  itemIds: z.array(z.string().min(1)).min(1),
})

export type Drill = z.infer<typeof drillSchema>

export const bossNodeSchema = z.strictObject({
  id: z.string().min(1),
  itemId: z.string().min(1),
})

export const bossSchema = z.strictObject({
  nodes: z.array(bossNodeSchema).min(1),
  // T24 turns this into a typed pass rule.
  passRule: z.string().min(1),
})

export type Boss = z.infer<typeof bossSchema>

export const lessonSchema = z.strictObject({
  id: z.string().min(1),
  moduleId: z.string().min(1),
  mission: z.string().min(1),
  /** 2-3 plain-language lines describing the situation before phrases. */
  scene: z.string().min(1),
  itemIds: z.array(z.string().min(1)).min(1),
  drills: z.array(drillSchema).min(1),
  boss: bossSchema,
})

export type Lesson = z.infer<typeof lessonSchema>

/**
 * One file per module: `content/modules/<module-id>.json`.
 * The module metadata lives here so adding a module needs no app code change.
 */
export const moduleFileSchema = z.strictObject({
  id: z.string().min(1),
  number: z.number().int().min(1),
  title: z.string().min(1),
  theme: z.string().min(1),
  items: z.array(itemSchema),
  lessons: z.array(lessonSchema),
})

export type ModuleFile = z.infer<typeof moduleFileSchema>
