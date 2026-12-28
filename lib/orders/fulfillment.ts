export const stages = ["pending", "processing", "shipped", "delivered"] as const;

export function previousStage(target: string) {
  return stages[stages.findIndex(stage => stage === target) - 1] as string | undefined;
}
