import * as THREE from "three";

export function createArchitecturalGridTexture(isDark: boolean): THREE.CanvasTexture {
    const size = 1024;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");

    if (ctx) {
        ctx.clearRect(0, 0, size, size);
        const step = 64;
        ctx.strokeStyle = isDark ? "rgba(255, 255, 255, 0.16)" : "rgba(20, 22, 25, 0.14)";
        ctx.lineWidth = 1;

        for (let i = 0; i <= size; i += step) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, size);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(size, i);
            ctx.stroke();
        }

        ctx.strokeStyle = isDark ? "rgba(245, 158, 11, 0.35)" : "rgba(217, 78, 31, 0.35)";
        ctx.lineWidth = 1.5;
        for (let x = step; x < size; x += step * 2) {
            for (let y = step; y < size; y += step * 2) {
                ctx.beginPath();
                ctx.moveTo(x - 5, y);
                ctx.lineTo(x + 5, y);
                ctx.moveTo(x, y - 5);
                ctx.lineTo(x, y + 5);
                ctx.stroke();
            }
        }

        // Radial alpha fade dissolves the floor grid before reaching canvas bounds
        ctx.globalCompositeOperation = "destination-in";
        const mask = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
        mask.addColorStop(0, "rgba(0, 0, 0, 1)");
        mask.addColorStop(0.62, "rgba(0, 0, 0, 0.45)");
        mask.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = mask;
        ctx.fillRect(0, 0, size, size);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
}
