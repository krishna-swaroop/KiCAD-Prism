import { useEffect, useRef } from "react";
import * as echarts from "echarts/core";
import { BarChart, LineChart, SankeyChart } from "echarts/charts";
import {
    DataZoomComponent, GridComponent, LegendComponent, MarkAreaComponent, MarkLineComponent, MarkPointComponent, TooltipComponent, VisualMapComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

import { cn } from "@/lib/utils";

import { useLatest } from "../../use-latest";

echarts.use([
    BarChart, LineChart, SankeyChart, GridComponent, TooltipComponent, LegendComponent, MarkLineComponent, MarkPointComponent,
    MarkAreaComponent, DataZoomComponent, VisualMapComponent, CanvasRenderer,
]);

/** Prism's shadcn tokens as colours a canvas understands. */
export interface ChartTheme {
    foreground: string;
    muted: string;
    border: string;
    card: string;
    primary: string;
    warning: string;
    destructive: string;
    success: string;
    /** Categorical colours, from the System Builder's kind tokens. */
    series: string[];
}

export function chartTheme(element: Element): ChartTheme {
    const style = getComputedStyle(element);
    const token = (name: string, alpha?: number) => {
        const [h, s, l] = style.getPropertyValue(`--${name}`).trim().split(/\s+/);
        if (!h) return "#888";
        return alpha === undefined ? `hsl(${h}, ${s}, ${l})` : `hsla(${h}, ${s}, ${l}, ${alpha})`;
    };
    return {
        foreground: token("foreground"),
        muted: token("muted-foreground"),
        border: token("border"),
        card: token("card"),
        primary: token("primary"),
        warning: token("warning"),
        destructive: token("destructive"),
        success: token("success"),
        series: ["kind-board", "kind-subsystem", "kind-module", "kind-harness", "kind-link"].map((name) => token(name)),
    };
}

/** Axis, tooltip and text defaults in the app's look. */
export function baseOption(theme: ChartTheme): echarts.EChartsCoreOption {
    const axis = {
        axisLine: { lineStyle: { color: theme.border } },
        axisTick: { lineStyle: { color: theme.border } },
        axisLabel: { color: theme.muted, fontSize: 11 },
        splitLine: { lineStyle: { color: theme.border } },
        nameTextStyle: { color: theme.muted, fontSize: 11 },
    };
    return {
        backgroundColor: "transparent",
        color: theme.series,
        textStyle: { fontFamily: "Inter Variable, Inter, sans-serif", color: theme.foreground, fontSize: 11 },
        tooltip: {
            backgroundColor: theme.card,
            borderColor: theme.border,
            textStyle: { color: theme.foreground, fontSize: 12 },
            extraCssText: "border-radius: 6px; box-shadow: none;",
        },
        xAxis: axis,
        yAxis: axis,
        animationDuration: 250,
    };
}

type Props = {
    /** Builds the option from the theme, so it follows the app's tokens. */
    option: (theme: ChartTheme) => echarts.EChartsCoreOption;
    className?: string;
    onClick?: (params: { name?: string; dataIndex?: number; data?: unknown; seriesName?: string }) => void;
    /** A click anywhere in the first grid, as axis values [x, y]. */
    onPlotClick?: (value: [number, number]) => void;
};

/** One ECharts instance that resizes with its box and is themed from Prism's tokens. */
export function EChart({ option, className, onClick, onPlotClick }: Props) {
    const host = useRef<HTMLDivElement>(null);
    const chart = useRef<echarts.ECharts | null>(null);
    const click = useLatest(onClick);
    const plotClick = useLatest(onPlotClick);

    useEffect(() => {
        const element = host.current;
        if (!element) return;
        const instance = echarts.init(element, undefined, { renderer: "canvas" });
        chart.current = instance;
        instance.on("click", (params) => click.current?.(params as Parameters<NonNullable<Props["onClick"]>>[0]));
        const zr = instance.getZr();
        const onPlot = (event: { offsetX: number; offsetY: number }) => {
            const at = [event.offsetX, event.offsetY];
            if (!plotClick.current || !instance.containPixel({ gridIndex: 0 }, at)) return;
            const value = instance.convertFromPixel({ gridIndex: 0 }, at) as number[];
            if (Number.isFinite(value[0]) && Number.isFinite(value[1])) plotClick.current([value[0], value[1]]);
        };
        zr.on("click", onPlot);
        const observer = new ResizeObserver(() => instance.resize());
        observer.observe(element);
        instance.setOption(option(chartTheme(element)), true);
        return () => {
            zr.off("click", onPlot);
            observer.disconnect();
            instance.dispose();
            chart.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- created once; options update below
    }, []);

    useEffect(() => {
        const element = host.current;
        // react-doctor-disable-next-line no-pass-data-to-parent - `option` builds the chart's option from the theme; nothing goes back to the parent
        if (chart.current && element) chart.current.setOption(option(chartTheme(element)), true);
    }, [option]);

    return <div ref={host} className={cn("h-full w-full", className)} />;
}
