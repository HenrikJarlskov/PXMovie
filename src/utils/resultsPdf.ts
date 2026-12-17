import { jsPDF } from 'jspdf';
import type { ParticipantPublicState } from '../types/quiz';

export interface QuizResultsPdfInput {
  quizName: string;
  roomCode?: string;
  questionCount: number;
  neutralizedCount?: number;
  participants: ParticipantPublicState[];
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(1, maxChars - 1))}...`;
}

function sanitizeFileName(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'movie-quiz';
}

export function downloadQuizResultsPdf({
  quizName,
  roomCode,
  questionCount,
  neutralizedCount = 0,
  participants,
}: QuizResultsPdfInput): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  const generatedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const generatedTime = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  // ---------------------------------------------------------------------------
  // 1. Header Banner (Deep Cinema Slate + Gold Accent Bar)
  // ---------------------------------------------------------------------------
  doc.setFillColor(13, 15, 20);
  doc.rect(0, 0, pageWidth, 42, 'F');

  doc.setFillColor(229, 180, 84);
  doc.rect(0, 42, pageWidth, 1.5, 'F');

  doc.setTextColor(229, 180, 84);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('PXMOVIE  |  FINAL QUIZ RESULTS', margin, 14);

  doc.setTextColor(244, 241, 234);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(21);
  doc.text(truncateText(quizName, 38), margin, 25);

  doc.setTextColor(164, 172, 188);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const metaParts = [
    `${questionCount} Scored Questions`,
    neutralizedCount > 0 ? `${neutralizedCount} Neutralized` : null,
    `${participants.length} ${participants.length === 1 ? 'Participant' : 'Participants'}`,
    roomCode ? `Room ${roomCode}` : null,
    `${generatedDate}, ${generatedTime}`,
  ].filter(Boolean);
  doc.text(metaParts.join('  ·  '), margin, 34);

  let y = 52;

  // ---------------------------------------------------------------------------
  // 2. Summary Metrics Strip
  // ---------------------------------------------------------------------------
  const topScore = participants[0]?.score ?? 0;
  const avgScore =
    participants.length > 0
      ? Math.round(
          participants.reduce((sum, p) => sum + p.score, 0) / participants.length
        )
      : 0;
  const avgAccuracy =
    participants.length > 0 && questionCount > 0
      ? Math.round(
          (participants.reduce((sum, p) => sum + p.correctCount, 0) /
            (participants.length * questionCount)) *
            100
        )
      : 0;

  const kpiWidth = (contentWidth - 8) / 3;
  const kpis = [
    {
      label: 'CHAMPION',
      value: participants[0] ? truncateText(participants[0].name, 16) : 'No Players',
      sub: participants[0] ? `${topScore.toLocaleString()} pts` : '-',
    },
    {
      label: 'AVERAGE SCORE',
      value: `${avgScore.toLocaleString()} pts`,
      sub: `Across ${participants.length} players`,
    },
    {
      label: 'GROUP ACCURACY',
      value: `${avgAccuracy}%`,
      sub: `${questionCount} total questions`,
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (kpiWidth + 4);
    doc.setFillColor(248, 249, 251);
    doc.setDrawColor(226, 230, 238);
    doc.roundedRect(x, y, kpiWidth, 22, 2.5, 2.5, 'FD');

    doc.setTextColor(110, 119, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(kpi.label, x + 4, y + 6.5);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.text(kpi.value, x + 4, y + 13.5);

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(kpi.sub, x + 4, y + 18.8);
  });

  y += 30;

  if (participants.length === 0) {
    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text('No participants recorded scores in this quiz session.', margin, y + 8);
    doc.save(`${sanitizeFileName(quizName)}-results.pdf`);
    return;
  }

  // ---------------------------------------------------------------------------
  // 3. Visual Top 3 Trophy Podium Overview
  // ---------------------------------------------------------------------------
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Top 3 Podium Overview', margin, y);
  y += 5;

  const podiumBoxHeight = 56;
  doc.setFillColor(18, 22, 30);
  doc.roundedRect(margin, y, contentWidth, podiumBoxHeight, 3, 3, 'F');

  const slotGap = 5;
  const slotWidth = (contentWidth - 16 - slotGap * 2) / 3;
  const podiumBaseY = y + podiumBoxHeight - 5;

  const podiumSlots: Array<{
    player: ParticipantPublicState | undefined;
    rankLabel: string;
    medalLabel: string;
    colIndex: number;
    pedestalHeight: number;
    accentRgb: [number, number, number];
    fillRgb: [number, number, number];
  }> = [
    {
      player: participants[1],
      rankLabel: '2ND PLACE',
      medalLabel: 'Silver Trophy',
      colIndex: 0,
      pedestalHeight: 28,
      accentRgb: [192, 199, 214],
      fillRgb: [32, 38, 50],
    },
    {
      player: participants[0],
      rankLabel: '1ST PLACE',
      medalLabel: 'Gold Trophy',
      colIndex: 1,
      pedestalHeight: 37,
      accentRgb: [229, 180, 84],
      fillRgb: [46, 38, 22],
    },
    {
      player: participants[2],
      rankLabel: '3RD PLACE',
      medalLabel: 'Bronze Trophy',
      colIndex: 2,
      pedestalHeight: 23,
      accentRgb: [205, 135, 86],
      fillRgb: [40, 30, 24],
    },
  ];

  podiumSlots.forEach((slot) => {
    if (!slot.player) return;
    const x = margin + 8 + slot.colIndex * (slotWidth + slotGap);
    const topY = podiumBaseY - slot.pedestalHeight;
    const centerX = x + slotWidth / 2;

    // Player name above pedestal
    doc.setTextColor(244, 241, 234);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(truncateText(slot.player.name, 16), centerX, topY - 4, {
      align: 'center',
    });

    // Pedestal block
    doc.setFillColor(...slot.fillRgb);
    doc.setDrawColor(...slot.accentRgb);
    doc.setLineWidth(0.5);
    doc.roundedRect(x, topY, slotWidth, slot.pedestalHeight, 2, 2, 'FD');

    // Medal Accent Top Bar
    doc.setFillColor(...slot.accentRgb);
    doc.rect(x, topY, slotWidth, 2.2, 'F');

    // Rank & Medal Text
    doc.setTextColor(...slot.accentRgb);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(slot.rankLabel, centerX, topY + 7.5, { align: 'center' });

    doc.setTextColor(200, 207, 222);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(slot.medalLabel, centerX, topY + 12, { align: 'center' });

    // Score & Correct count
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`${slot.player.score.toLocaleString()} pts`, centerX, podiumBaseY - 6.5, {
      align: 'center',
    });

    doc.setTextColor(155, 164, 184);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(
      `${slot.player.correctCount}/${questionCount} correct`,
      centerX,
      podiumBaseY - 2.3,
      { align: 'center' }
    );
  });

  y += podiumBoxHeight + 10;

  // ---------------------------------------------------------------------------
  // 4. Visual Score Distribution Bars (Top 8 Participants)
  // ---------------------------------------------------------------------------
  const barParticipants = participants.slice(0, 8);
  const maxBarScore = Math.max(1, barParticipants[0]?.score ?? 1);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Score Comparison', margin, y);
  y += 6;

  const labelColWidth = 42;
  const scoreColWidth = 22;
  const barMaxWidth = contentWidth - labelColWidth - scoreColWidth - 6;

  barParticipants.forEach((player, idx) => {
    const ratio = Math.max(0.03, player.score / maxBarScore);
    const barW = barMaxWidth * ratio;

    doc.setTextColor(30, 41, 59);
    doc.setFont('helvetica', idx === 0 ? 'bold' : 'normal');
    doc.setFontSize(8.5);
    doc.text(`#${idx + 1} ${truncateText(player.name, 18)}`, margin, y + 3.8);

    // Track
    doc.setFillColor(238, 242, 247);
    doc.roundedRect(margin + labelColWidth, y, barMaxWidth, 5, 1.5, 1.5, 'F');

    // Filled bar (Gold / Silver / Bronze / Slate)
    if (idx === 0) {
      doc.setFillColor(229, 180, 84);
    } else if (idx === 1) {
      doc.setFillColor(148, 163, 184);
    } else if (idx === 2) {
      doc.setFillColor(205, 135, 86);
    } else {
      doc.setFillColor(51, 65, 85);
    }
    doc.roundedRect(margin + labelColWidth, y, barW, 5, 1.5, 1.5, 'F');

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(
      `${player.score.toLocaleString()}`,
      margin + contentWidth,
      y + 3.8,
      { align: 'right' }
    );

    y += 7.5;
  });

  y += 6;

  // ---------------------------------------------------------------------------
  // 5. Complete Ranked Leaderboard Table (with multi-page support)
  // ---------------------------------------------------------------------------
  const drawTableHeader = (startY: number) => {
    doc.setFillColor(13, 15, 20);
    doc.roundedRect(margin, startY, contentWidth, 8.5, 1.5, 1.5, 'F');

    doc.setTextColor(244, 241, 234);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('RANK', margin + 4, startY + 5.6);
    doc.text('PARTICIPANT', margin + 22, startY + 5.6);
    doc.text('CORRECT', margin + 114, startY + 5.6, { align: 'right' });
    doc.text('ACCURACY', margin + 142, startY + 5.6, { align: 'right' });
    doc.text('TOTAL POINTS', margin + contentWidth - 4, startY + 5.6, {
      align: 'right',
    });
    return startY + 10.5;
  };

  if (y > pageHeight - 40) {
    doc.addPage();
    y = 20;
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Full Leaderboard', margin, y);
  y += 4.5;
  y = drawTableHeader(y);

  const rowHeight = 8.2;

  participants.forEach((player, idx) => {
    if (y + rowHeight > pageHeight - 18) {
      doc.addPage();
      y = 20;
      y = drawTableHeader(y);
    }

    const rank = idx + 1;
    const accuracyPct =
      questionCount > 0 ? Math.round((player.correctCount / questionCount) * 100) : 0;

    if (idx % 2 === 1) {
      doc.setFillColor(248, 249, 251);
      doc.rect(margin, y - 1, contentWidth, rowHeight, 'F');
    }

    // Subtle divider line
    doc.setDrawColor(235, 238, 244);
    doc.setLineWidth(0.2);
    doc.line(margin, y + rowHeight - 1, margin + contentWidth, y + rowHeight - 1);

    // Rank column
    if (rank === 1) {
      doc.setTextColor(180, 130, 30);
    } else if (rank === 2) {
      doc.setTextColor(100, 116, 139);
    } else if (rank === 3) {
      doc.setTextColor(168, 96, 46);
    } else {
      doc.setTextColor(71, 85, 105);
    }
    doc.setFont('helvetica', rank <= 3 ? 'bold' : 'normal');
    doc.setFontSize(9);
    const rankStr =
      rank === 1 ? '#1 Gold' : rank === 2 ? '#2 Silver' : rank === 3 ? '#3 Bronze' : `#${rank}`;
    doc.text(rankStr, margin + 4, y + 4.8);

    // Participant Name
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', rank <= 3 ? 'bold' : 'normal');
    doc.text(truncateText(player.name, 34), margin + 22, y + 4.8);

    // Correct count
    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.text(`${player.correctCount} / ${questionCount}`, margin + 114, y + 4.8, {
      align: 'right',
    });

    // Accuracy %
    doc.text(`${accuracyPct}%`, margin + 142, y + 4.8, { align: 'right' });

    // Total Score
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.text(player.score.toLocaleString(), margin + contentWidth - 4, y + 4.8, {
      align: 'right',
    });

    y += rowHeight;
  });

  // ---------------------------------------------------------------------------
  // 6. Page Footers
  // ---------------------------------------------------------------------------
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 230, 238);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);

    doc.setTextColor(130, 140, 158);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('Generated by PXMovie Live Movie Quiz', margin, pageHeight - 8);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 8, {
      align: 'right',
    });
  }

  doc.save(`${sanitizeFileName(quizName)}-results.pdf`);
}
