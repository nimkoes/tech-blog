"use client";

import { useEffect, useId, useState } from "react";
import { useTheme } from "~/context/ThemeContext";
import CodeBlock from "./CodeBlock";
import styles from "./MermaidDiagram.module.scss";

interface MermaidDiagramProps {
  chart: string;
}

interface RenderedDiagram {
  svg: string;
}

const MERMAID_COLORS = {
  light: {
    background: "#ffffff",
    surface: "#f8fafc",
    surfaceMuted: "#f1f5f9",
    text: "#1f2937",
    textMuted: "#475569",
    accent: "#2563eb",
    accentSoft: "#dbeafe",
    border: "#cbd5e1",
    line: "#64748b",
    palette: ["#dbeafe", "#e0f2fe", "#e0e7ff", "#f1f5f9"],
  },
  dark: {
    background: "#1a1a1a",
    surface: "#23272e",
    surfaceMuted: "#2d313a",
    text: "#f3f4f6",
    textMuted: "#cbd5e1",
    accent: "#60a5fa",
    accentSoft: "#1e3a5f",
    border: "#475569",
    line: "#94a3b8",
    palette: ["#1e3a5f", "#1f4158", "#293856", "#303640"],
  },
} as const;

function createThemeVariables(theme: "light" | "dark") {
  const colors = MERMAID_COLORS[theme];
  const scales = Object.fromEntries(
    Array.from({ length: 12 }, (_, index) => [`cScale${index}`, colors.palette[index % colors.palette.length]]),
  );
  const scaleLabels = Object.fromEntries(Array.from({ length: 12 }, (_, index) => [`cScaleLabel${index}`, colors.text]));

  return {
    darkMode: false,
    // 기본 글자는 본문(16px)과 같게 둔다. 휴대폰에서는 본문 글자 크기 조절로 함께 키울 수 있다.
    fontSize: "16px",
    background: colors.background,
    primaryColor: colors.accentSoft,
    primaryTextColor: colors.text,
    primaryBorderColor: colors.accent,
    secondaryColor: colors.surface,
    secondaryTextColor: colors.text,
    secondaryBorderColor: colors.border,
    tertiaryColor: colors.surfaceMuted,
    tertiaryTextColor: colors.text,
    tertiaryBorderColor: colors.border,
    textColor: colors.text,
    mainBkg: colors.surface,
    secondBkg: colors.surfaceMuted,
    nodeBorder: colors.border,
    lineColor: colors.line,
    edgeLabelBackground: colors.background,
    clusterBkg: colors.surface,
    clusterBorder: colors.border,
    titleColor: colors.text,
    // Mermaid의 neo 스타일은 노드마다 SVG 필터를 만든다. 큰 SVG가 여러 개면
    // 스크롤 방향을 바꿀 때 필터 레이어를 다시 합성하며 화면이 멈칫할 수 있다.
    dropShadow: "none",
    nodeShadow: false,
    useGradient: false,
    actorBkg: colors.surface,
    actorBorder: colors.accent,
    actorTextColor: colors.text,
    actorLineColor: colors.line,
    signalColor: colors.line,
    signalTextColor: colors.text,
    labelBoxBkgColor: colors.surface,
    labelBoxBorderColor: colors.border,
    labelTextColor: colors.text,
    loopTextColor: colors.textMuted,
    noteBkgColor: colors.accentSoft,
    noteBorderColor: colors.accent,
    noteTextColor: colors.text,
    git0: colors.accent,
    gitBranchLabel0: "#ffffff",
    ...scales,
    ...scaleLabels,
  };
}

function prepareStaticDiagram(svg: string, chart: string) {
  // Mermaid의 foreignObject 라벨에는 HTML의 <br>처럼 닫는 태그가 없는
  // 요소가 들어간다. XML 파서로 읽으면 정상 SVG도 오류 문서로 바뀔 수
  // 있으므로, 실제 브라우저에 삽입되는 방식과 같은 HTML 파서를 사용한다.
  const document = new DOMParser().parseFromString(svg, "text/html");
  const root = document.querySelector("svg");

  if (!root) return svg;

  // 블로그의 Mermaid는 읽기 전용이다. Mermaid가 SVG 안에 넣는 애니메이션과
  // 그림자 필터를 끄면 렌더링 후에도 메인 스크롤이 가벼운 상태로 유지된다.
  const staticStyle = document.createElementNS("http://www.w3.org/2000/svg", "style");
  staticStyle.textContent = `
    *, *::before, *::after {
      animation: none !important;
      transition: none !important;
      filter: none !important;
    }
  `;
  root.insertBefore(staticStyle, root.firstChild);

  // 옆으로 긴 그림은 본문 폭에 맞춰 통째로 줄어 글자가 본문보다 훨씬 작아진다.
  // 글자가 15px(16px 의 15/16) 아래로 작아지지 않을 최소 폭을 두고, 넘치면 가로로 스크롤한다.
  const viewBoxWidth = Number(root.getAttribute("viewBox")?.trim().split(/\s+/)[2]);
  if (Number.isFinite(viewBoxWidth) && viewBoxWidth > 0) {
    root.style.setProperty("--diagram-min-width", `${Math.ceil((viewBoxWidth * 15) / 16)}px`);
  }

  if (/^\s*timeline(?:\s|$)/.test(chart)) {
    const title = document.querySelector('svg > text[font-weight="bold"]');

    if (title) {
      title.setAttribute("x", "50%");
      title.setAttribute("text-anchor", "middle");
      title.classList.add("timeline-title");
    }
  }

  return root.outerHTML;
}

export default function MermaidDiagram({ chart }: MermaidDiagramProps) {
  const reactId = useId();
  const { theme } = useTheme();
  const [diagram, setDiagram] = useState<RenderedDiagram | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function renderDiagram() {
      setDiagram(null);
      setError(false);

      try {
        const { default: mermaid } = await import("mermaid");
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          // 시퀀스 다이어그램 등 일부 종류는 themeVariables 가 아니라 전체 fontSize 를 쓴다.
          fontSize: 16,
          theme: "base",
          look: "neo",
          themeVariables: createThemeVariables(theme),
          fontFamily: "Pretendard Variable, Pretendard, sans-serif",
          // 본문 사이에 끼는 그림이라 상자 사이 간격과 상자 안 여백을 Mermaid 기본값보다 좁게 둔다.
          flowchart: {
            curve: "basis",
            nodeSpacing: 20,
            rankSpacing: 28,
            padding: 8,
            diagramPadding: 4,
            useMaxWidth: true,
          },
          sequence: {
            actorMargin: 36,
            boxMargin: 8,
            messageMargin: 24,
            diagramMarginX: 8,
            diagramMarginY: 4,
            useMaxWidth: true,
          },
          mindmap: {
            colorBy: "depth",
            padding: 12,
            maxNodeWidth: 220,
            useMaxWidth: true,
          },
          timeline: {
            diagramMarginX: 12,
            diagramMarginY: 10,
            useMaxWidth: true,
          },
        });

        const diagramId = `mermaid-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}-${theme}`;
        const rendered = await mermaid.render(diagramId, chart);

        if (!cancelled) {
          setDiagram({
            svg: prepareStaticDiagram(rendered.svg, chart),
          });
        }
      } catch {
        if (!cancelled) setError(true);
      }
    }

    void renderDiagram();

    return () => {
      cancelled = true;
    };
  }, [chart, reactId, theme]);

  if (error) {
    return (
      <div className={styles.error} role="group" aria-label="렌더링하지 못한 Mermaid 다이어그램">
        <p>다이어그램을 그리지 못했습니다. 아래 원문을 확인해 주세요.</p>
        <CodeBlock className="language-mermaid">{chart}</CodeBlock>
      </div>
    );
  }

  return (
    <figure className={styles.figure} role="img" aria-label="Mermaid 다이어그램">
      {diagram ? (
        <div className={styles.diagram} aria-hidden="true" dangerouslySetInnerHTML={{ __html: diagram.svg }} />
      ) : (
        <div className={styles.loading}>다이어그램을 그리는 중입니다.</div>
      )}
    </figure>
  );
}
