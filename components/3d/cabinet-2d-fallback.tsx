"use client";

import { cn } from "@/lib/utils";
import type { CabinetDrawerConfig } from "@/types/reactbits";

interface Cabinet2DFallbackProps {
    drawers: readonly CabinetDrawerConfig[];
    activeDrawerId: string | null;
    onSelectDrawer: (id: string) => void;
    className?: string;
}

export function Cabinet2DFallback({ drawers, activeDrawerId, onSelectDrawer, className = "" }: Cabinet2DFallbackProps) {
    return (
        <div className={cn("flex h-full w-full items-center justify-end p-6", className)}>
            <div className="w-full max-w-xs space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Indeks Laci (2D)</p>
                {drawers.map((drawer) => (
                    <button
                        key={drawer.id}
                        type="button"
                        onClick={() => onSelectDrawer(drawer.id)}
                        className={cn(
                            "flex w-full items-center justify-between border-l-2 bg-surface/80 px-3.5 py-2.5 text-left font-mono text-xs transition-colors",
                            activeDrawerId === drawer.id ? "border-primary text-foreground" : "border-border text-muted-foreground hover:text-foreground"
                        )}
                    >
                        <span>{drawer.indexCode} · {drawer.label}</span>
                        {typeof drawer.count === "number" && <span>{drawer.count}</span>}
                    </button>
                ))}
            </div>
        </div>
    );
}
