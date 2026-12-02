import * as THREE from "three";
import type { CartridgeArtifactMeta } from "@/types/reactbits";

export function createCartridgeLabelTexture(meta: CartridgeArtifactMeta, isDark: boolean): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 384;
    const ctx = canvas.getContext("2d");

    if (ctx) {
        const accent = meta.isPublic ? "#10b981" : "#f59e0b";
        ctx.fillStyle = isDark ? "#13151b" : "#f8f7f2";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = accent;
        ctx.fillRect(0, 0, canvas.width, 12);

        ctx.fillStyle = isDark ? "#a1a1aa" : "#57534e";
        ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(meta.language.toUpperCase(), 32, 62);

        ctx.fillStyle = accent;
        const statusText = meta.isPublic ? "● PUBLIC" : "● PRIVATE";
        ctx.fillText(statusText, canvas.width - ctx.measureText(statusText).width - 32, 62);

        ctx.fillStyle = isDark ? "rgba(255,255,255,0.12)" : "rgba(20,22,25,0.12)";
        ctx.fillRect(32, 82, canvas.width - 64, 2);

        ctx.fillStyle = isDark ? "#f4f4f5" : "#121316";
        ctx.font = '700 38px "Space Grotesk", system-ui, sans-serif';
        const words = (meta.title.trim() || "Untitled Snippet").slice(0, 44).split(/\s+/);
        let line1 = "";
        let line2 = "";
        for (const word of words) {
            if (!line2 && (line1 + " " + word).trim().length <= 22) line1 = (line1 + " " + word).trim();
            else line2 = (line2 + " " + word).trim();
        }
        ctx.fillText(line1, 32, 148);
        if (line2) ctx.fillText(line2.length > 22 ? `${line2.slice(0, 21)}…` : line2, 32, 198);

        [220, 340, 270].forEach((bw, idx) => {
            ctx.fillStyle = idx === 0 ? accent : isDark ? "rgba(255,255,255,0.16)" : "rgba(20,22,25,0.15)";
            ctx.fillRect(32, 236 + idx * 18, bw, 6);
        });

        ctx.fillStyle = isDark ? "rgba(255,255,255,0.08)" : "rgba(20,22,25,0.06)";
        ctx.fillRect(0, canvas.height - 68, canvas.width, 68);

        ctx.fillStyle = isDark ? "#e4e4e7" : "#1c1e24";
        ctx.font = '500 21px "JetBrains Mono", ui-monospace, monospace';
        const slugStr = meta.slugLabel.length > 34 ? `${meta.slugLabel.slice(0, 33)}…` : meta.slugLabel;
        ctx.fillText(slugStr, 32, canvas.height - 26);

        if (meta.subtitle) {
            ctx.fillStyle = isDark ? "#a1a1aa" : "#57534e";
            ctx.fillText(meta.subtitle, canvas.width - ctx.measureText(meta.subtitle).width - 32, canvas.height - 26);
        }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
}
