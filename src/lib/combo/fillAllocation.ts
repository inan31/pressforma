import type { ComboJob } from "./index";
import type { Placement } from "./nesting";
import type { EmptySlot } from "./slotFit";
import { countFitInSlots, mergeAdjacentSlots } from "./slotFit";

type WorkingSlot = EmptySlot & { slotId: string };

export type FillJobAllocation = {
  job: ComboJob;
  requestedQty: number;
  allocatedQty: number;
  capacity: number;
  sheetsUsed: number;
  perSheetCapacities: number[];
  placementsBySheet: Placement[][];
};

export type FillAllocationResult = {
  jobs: FillJobAllocation[];
  remainingSlotsBySheet: EmptySlot[][];
  fillPlacementsBySheet: Placement[][];
};

type FitOption = {
  rotated: boolean;
  outerW: number;
  outerH: number;
  cols: number;
  rows: number;
  capacity: number;
  usedArea: number;
};

function getFitOptions(slot: EmptySlot, job: ComboJob, kerf = 0): FitOption[] {
  const bleed = job.bleed ?? 0.125;
  const baseW = job.pieceW + bleed * 2 + kerf;
  const baseH = job.pieceH + bleed * 2 + kerf;
  const options: FitOption[] = [];

  const push = (outerW: number, outerH: number, rotated: boolean) => {
    const cols = Math.floor(slot.w / outerW);
    const rows = Math.floor(slot.h / outerH);
    const capacity = cols * rows;
    if (capacity <= 0) return;
    options.push({
      rotated,
      outerW,
      outerH,
      cols,
      rows,
      capacity,
      usedArea: capacity * outerW * outerH,
    });
  };

  push(baseW, baseH, false);
  if (job.rotate && Math.abs(baseW - baseH) > 1e-6) {
    push(baseH, baseW, true);
  }

  return options.sort((a, b) => {
    if (b.capacity !== a.capacity) return b.capacity - a.capacity;
    if (b.usedArea !== a.usedArea) return b.usedArea - a.usedArea;
    return Number(a.rotated) - Number(b.rotated);
  });
}

function bestFitForSlot(slot: EmptySlot, job: ComboJob, kerf = 0): FitOption | null {
  return getFitOptions(slot, job, kerf)[0] ?? null;
}

function allocateWithinSlot(args: {
  slot: WorkingSlot;
  job: ComboJob;
  fit: FitOption;
  need: number;
}): { placements: Placement[]; placed: number; leftovers: WorkingSlot[] } {
  const { slot, job, fit, need } = args;
  if (need <= 0 || fit.capacity <= 0) {
    return { placements: [], placed: 0, leftovers: [slot] };
  }

  const placed = Math.min(need, fit.capacity);
  const fullCols = Math.floor(placed / fit.rows);
  const partialRows = placed % fit.rows;
  const colsUsed = fullCols + (partialRows > 0 ? 1 : 0);
  const placements: Placement[] = [];

  for (let col = 0; col < fullCols; col++) {
    for (let row = 0; row < fit.rows; row++) {
      placements.push({
        jobId: job.id,
        x: slot.x + col * fit.outerW,
        y: slot.y + row * fit.outerH,
        w: fit.outerW,
        h: fit.outerH,
        rotated: fit.rotated,
      });
    }
  }

  if (partialRows > 0) {
    for (let row = 0; row < partialRows; row++) {
      placements.push({
        jobId: job.id,
        x: slot.x + fullCols * fit.outerW,
        y: slot.y + row * fit.outerH,
        w: fit.outerW,
        h: fit.outerH,
        rotated: fit.rotated,
      });
    }
  }

  const leftovers: WorkingSlot[] = [];
  const rightW = slot.w - colsUsed * fit.outerW;
  if (rightW > 0.05) {
    leftovers.push({
      x: slot.x + colsUsed * fit.outerW,
      y: slot.y,
      w: rightW,
      h: slot.h,
      kind: slot.kind,
      slotId: `${slot.slotId}-r`,
    });
  }

  if (partialRows > 0) {
    const bottomH = slot.h - partialRows * fit.outerH;
    if (bottomH > 0.05) {
      leftovers.push({
        x: slot.x + fullCols * fit.outerW,
        y: slot.y + partialRows * fit.outerH,
        w: fit.outerW,
        h: bottomH,
        kind: slot.kind,
        slotId: `${slot.slotId}-b`,
      });
    }
  }

  return { placements, placed, leftovers };
}

export function measureFillCapacity(
  remainingSlotsBySheet: EmptySlot[][],
  job: ComboJob,
  kerf = 0
) {
  const perSheetCapacities = remainingSlotsBySheet.map((slots) =>
    countFitInSlots(mergeAdjacentSlots(slots), job.pieceW, job.pieceH, job.bleed ?? 0.125, kerf)
  );
  const totalFits = perSheetCapacities.reduce((sum, value) => sum + value, 0);
  const sheetsUsed = perSheetCapacities.filter((value) => value > 0).length;

  return {
    totalFits,
    perSheetCapacities,
    sheetsUsed,
    sheetsNeededForQty(qty: number) {
      if (qty <= 0) return 0;
      let covered = 0;
      for (let i = 0; i < perSheetCapacities.length; i++) {
        covered += perSheetCapacities[i];
        if (covered >= qty) return i + 1;
      }
      return perSheetCapacities.length;
    },
  };
}

export function allocateFillJobs(params: {
  baseSlots: EmptySlot[];
  totalSheets: number;
  jobs: ComboJob[];
  kerf?: number;
}): FillAllocationResult {
  const { baseSlots, totalSheets, jobs, kerf = 0 } = params;

  const workingSlotsBySheet: WorkingSlot[][] = Array.from({ length: totalSheets }, (_, sheetIdx) =>
    mergeAdjacentSlots(baseSlots).map((slot, slotIdx) => ({ ...slot, slotId: `s${sheetIdx}-${slotIdx}` }))
  );

  const allocations: FillJobAllocation[] = [];
  const fillPlacementsBySheet: Placement[][] = Array.from({ length: totalSheets }, () => []);

  for (const job of jobs) {
    const capacityInfo = measureFillCapacity(
      workingSlotsBySheet.map((slots) => slots.map(({ slotId: _slotId, ...slot }) => slot)),
      job,
      kerf
    );

    let remainingQty = Math.max(0, job.qty);
    const placementsBySheet: Placement[][] = Array.from({ length: totalSheets }, () => []);

    for (let sheetIdx = 0; sheetIdx < totalSheets && remainingQty > 0; sheetIdx++) {
      const nextSlots: WorkingSlot[] = [];

      for (const slot of workingSlotsBySheet[sheetIdx]) {
        if (remainingQty <= 0) {
          nextSlots.push(slot);
          continue;
        }

        const fit = bestFitForSlot(slot, job, kerf);
        if (!fit) {
          nextSlots.push(slot);
          continue;
        }

        const allocation = allocateWithinSlot({ slot, job, fit, need: remainingQty });
        placementsBySheet[sheetIdx].push(...allocation.placements);
        fillPlacementsBySheet[sheetIdx].push(...allocation.placements);
        remainingQty -= allocation.placed;
        nextSlots.push(...allocation.leftovers);
      }

      workingSlotsBySheet[sheetIdx] = nextSlots;
    }

    const allocatedQty = job.qty - remainingQty;
    allocations.push({
      job,
      requestedQty: job.qty,
      allocatedQty,
      capacity: capacityInfo.totalFits,
      sheetsUsed: placementsBySheet.filter((placements) => placements.length > 0).length,
      perSheetCapacities: capacityInfo.perSheetCapacities,
      placementsBySheet,
    });
  }

  return {
    jobs: allocations,
    remainingSlotsBySheet: workingSlotsBySheet.map((slots) =>
      slots.map(({ slotId: _slotId, ...slot }) => slot)
    ),
    fillPlacementsBySheet,
  };
}