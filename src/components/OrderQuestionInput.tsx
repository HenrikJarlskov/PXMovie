import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  GripVertical,
  Lock,
  XCircle,
} from 'lucide-react';
import type { OrderQuestionData } from '../types/quiz';

interface OrderQuestionInputProps {
  questionKey: string;
  options: [string, string, string, string];
  orderData: OrderQuestionData;
  isReveal: boolean;
  locked: boolean;
  submittedOrder: number[] | null;
  onSubmitOrder: (order: number[]) => void;
}

export const OrderQuestionInput: React.FC<OrderQuestionInputProps> = ({
  questionKey,
  options,
  orderData,
  isReveal,
  locked,
  submittedOrder,
  onSubmitOrder,
}) => {
  const [order, setOrder] = useState<number[]>([0, 1, 2, 3]);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const touchDragFromRef = useRef<number | null>(null);

  // Reset local ordering when a new question starts, or sync with submitted order on reconnect
  useEffect(() => {
    if (submittedOrder && submittedOrder.length === 4) {
      setOrder(submittedOrder);
    } else {
      setOrder([0, 1, 2, 3]);
    }
    setDraggingIdx(null);
    setDragOverIdx(null);
  }, [questionKey, submittedOrder]);

  // Allow pressing Enter to lock in current order during QUESTION phase
  useEffect(() => {
    if (isReveal || locked) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'BUTTON')
      ) {
        return;
      }
      e.preventDefault();
      onSubmitOrder(order);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isReveal, locked, order, onSubmitOrder]);

  const moveItem = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || toIndex < 0 || toIndex >= 4) return;
    setOrder((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  // HTML5 Desktop Drag & Drop handlers
  const handleDragStart = (e: React.DragEvent, slotIdx: number) => {
    if (locked || isReveal) return;
    setDraggingIdx(slotIdx);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(slotIdx));
  };

  const handleDragOver = (e: React.DragEvent, slotIdx: number) => {
    if (locked || isReveal) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggingIdx !== null && draggingIdx !== slotIdx) {
      moveItem(draggingIdx, slotIdx);
      setDraggingIdx(slotIdx);
    }
    setDragOverIdx(slotIdx);
  };

  const handleDragEnd = () => {
    setDraggingIdx(null);
    setDragOverIdx(null);
  };

  // Pointer-based drag support for touch devices (attached to grip handle)
  const handlePointerDown = (e: React.PointerEvent, slotIdx: number) => {
    if (locked || isReveal || e.pointerType === 'mouse') return;
    e.preventDefault();
    touchDragFromRef.current = slotIdx;
    setDraggingIdx(slotIdx);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (touchDragFromRef.current === null || !containerRef.current) return;
    const rows = Array.from(
      containerRef.current.querySelectorAll<HTMLElement>('[data-order-slot]')
    );
    const y = e.clientY;
    for (let i = 0; i < rows.length; i++) {
      const rect = rows[i].getBoundingClientRect();
      if (y >= rect.top && y <= rect.bottom) {
        if (i !== touchDragFromRef.current) {
          moveItem(touchDragFromRef.current, i);
          touchDragFromRef.current = i;
          setDraggingIdx(i);
        }
        break;
      }
    }
  };

  const handlePointerUp = () => {
    touchDragFromRef.current = null;
    setDraggingIdx(null);
    setDragOverIdx(null);
  };

  // REVEAL VIEW: Show correct top-to-bottom order with verified metrics + player comparison
  if (isReveal && orderData.correctOrder && orderData.optionValues) {
    const playerOrder = submittedOrder ?? order;
    return (
      <div className="mt-5">
        <div className="mb-2.5 flex items-center justify-between text-xs font-medium text-[#9BA4B8]">
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
            Correct Order · {orderData.criterionLabel}
          </span>
          <span>{orderData.directionLabel}</span>
        </div>

        <ol className="space-y-2.5">
          {orderData.correctOrder.map((optIdx, rank) => {
            const playerPlacedHere = submittedOrder ? playerOrder[rank] === optIdx : false;
            const playerRank = submittedOrder ? playerOrder.indexOf(optIdx) : -1;
            return (
              <li
                key={optIdx}
                className={`flex items-start justify-between gap-2.5 sm:gap-3 rounded-xl border px-3 sm:px-4 py-3.5 animate-answer-reveal ${
                  playerPlacedHere
                    ? 'border-emerald-400/75 bg-emerald-500/12 text-emerald-100'
                    : 'border-[#2C3344] bg-[#0D0F14] text-[#F4F1EA]'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:gap-3">
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold tabular-nums ${
                      playerPlacedHere
                        ? 'bg-emerald-500/25 text-emerald-200'
                        : 'bg-[#202634] text-[#E5B454]'
                    }`}
                  >
                    #{rank + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="break-words whitespace-normal text-sm sm:text-base font-semibold leading-snug">
                      {options[optIdx]}
                    </p>
                    {submittedOrder && !playerPlacedHere && playerRank >= 0 && (
                      <p className="mt-0.5 text-[11px] text-rose-300/90 tabular-nums">
                        You placed at #{playerRank + 1}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="rounded-md border border-[#323A4D] bg-[#161A22] px-2.5 py-1 font-mono text-xs font-bold text-[#E5B454] tabular-nums">
                    {orderData.optionValues?.[optIdx]}
                  </span>
                  {submittedOrder &&
                    (playerPlacedHere ? (
                      <CheckCircle2
                        className="h-4 w-4 text-emerald-400"
                        aria-label="Matched position"
                      />
                    ) : (
                      <XCircle
                        className="h-4 w-4 text-rose-400/80"
                        aria-label="Different position"
                      />
                    ))}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  // QUESTION VIEW: Interactive draggable list
  return (
    <div className="mt-5">
      <div className="mb-2 flex items-center justify-between gap-2 text-xs text-[#9BA4B8]">
        <span className="font-semibold text-[#E5B454]">
          #1 · {orderData.topLabel} (Top)
        </span>
        <span>Drag rows or use arrows</span>
      </div>

      <div ref={containerRef} className="space-y-2.5">
        {order.map((optIdx, slotIdx) => {
          const isDragging = draggingIdx === slotIdx;
          const isDragOver = dragOverIdx === slotIdx && draggingIdx !== slotIdx;
          return (
            <div
              key={optIdx}
              data-order-slot={slotIdx}
              draggable={!locked && !isReveal}
              onDragStart={(e) => handleDragStart(e, slotIdx)}
              onDragOver={(e) => handleDragOver(e, slotIdx)}
              onDrop={(e) => {
                e.preventDefault();
                handleDragEnd();
              }}
              onDragEnd={handleDragEnd}
              className={`flex min-h-[60px] items-center justify-between gap-2 sm:gap-3 rounded-xl border px-2.5 sm:px-3.5 py-3 transition-all select-none ${
                locked
                  ? 'border-[#E5B454]/45 bg-[#E5B454]/10 text-[#F4F1EA]'
                  : isDragging
                    ? 'border-[#E5B454] bg-[#242A38] text-[#F4F1EA] shadow-[0_8px_24px_rgba(0,0,0,0.45)] scale-[1.01]'
                    : isDragOver
                      ? 'border-[#E5B454]/70 bg-[#1B212E] text-[#F4F1EA]'
                      : 'border-[#2C3344] bg-[#0D0F14] text-[#F4F1EA] hover:border-[#4A556E] cursor-grab active:cursor-grabbing'
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                <span
                  onPointerDown={(e) => handlePointerDown(e, slotIdx)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className={`flex h-9 w-6 sm:w-7 shrink-0 items-center justify-center rounded-md touch-none ${
                    locked
                      ? 'text-[#6E778B]'
                      : 'text-[#8D96AA] hover:text-[#E5B454] cursor-grab active:cursor-grabbing'
                  }`}
                  aria-hidden="true"
                >
                  <GripVertical className="h-4 w-4" />
                </span>

                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#202634] font-mono text-xs font-bold text-[#E5B454] tabular-nums">
                  {slotIdx + 1}
                </span>

                <span className="min-w-0 flex-1 break-words whitespace-normal text-sm sm:text-base font-medium leading-snug">
                  {options[optIdx]}
                </span>
              </div>

              {!locked && (
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={slotIdx === 0}
                    onClick={() => moveItem(slotIdx, slotIdx - 1)}
                    aria-label={`Move ${options[optIdx]} up`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2C3344] bg-[#161A22] text-[#C8CFDE] hover:border-[#E5B454] hover:text-[#F4F1EA] disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-default"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={slotIdx === 3}
                    onClick={() => moveItem(slotIdx, slotIdx + 1)}
                    aria-label={`Move ${options[optIdx]} down`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2C3344] bg-[#161A22] text-[#C8CFDE] hover:border-[#E5B454] hover:text-[#F4F1EA] disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-default"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between text-xs text-[#9BA4B8]">
        <span className="font-semibold text-[#A4ACBC]">
          #4 · {orderData.bottomLabel} (Bottom)
        </span>
        <span>{orderData.criterionLabel}</span>
      </div>

      {!locked && (
        <button
          type="button"
          onClick={() => onSubmitOrder(order)}
          className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#E5B454] px-6 py-3.5 text-base font-semibold text-[#0D0F14] hover:bg-[#EEBF66] active:scale-[0.99] transition-all cursor-pointer"
        >
          <Lock className="h-4 w-4" aria-hidden="true" />
          Lock In Order
        </button>
      )}
    </div>
  );
};
