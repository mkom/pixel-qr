import type { useCreateState } from '../useCreateState';

/** The single state object shared by the mobile sections. Logic stays in the original hook. */
export type CreateState = ReturnType<typeof useCreateState>;
