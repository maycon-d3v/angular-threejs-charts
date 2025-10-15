import * as THREE from 'three';
import { Chart3DConfig } from '../chart-3d-threejs.component';

export abstract class BaseChart {
  protected scene!: THREE.Scene;
  protected chartData!: Chart3DConfig;
  protected visibleSeries!: Set<number>;
  protected defaultColors: string[] = [
    '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
    '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#14b8a6',
    '#6366f1', '#f43f5e', '#a855f7', '#0ea5e9', '#eab308'
  ];

  constructor(
    scene: THREE.Scene,
    chartData: Chart3DConfig,
    visibleSeries: Set<number>
  ) {
    this.scene = scene;
    this.chartData = chartData;
    this.visibleSeries = visibleSeries;
  }

  abstract create(): void;

  protected getSeriesColor(index: number, providedColor?: string): string {
    if (providedColor) return providedColor;
    return this.defaultColors[index % this.defaultColors.length];
  }

  protected addTextLabel(
    text: string,
    x: number,
    y: number,
    z: number,
    size: number = 0.6,
    color: string = '#1e293b',
    weight: string = 'normal',
    withBorder: boolean = false
  ): void {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;

    // Calculate dynamic canvas size based on text length
    const fontSize = 56;
    context.font = `${weight} ${fontSize}px Arial`;
    const metrics = context.measureText(text);
    const textWidth = metrics.width;

    // Set canvas size with padding
    const padding = withBorder ? 100 : 40;
    canvas.width = Math.max(512, textWidth + padding * 2);
    canvas.height = 256;

    // Re-set font after canvas resize
    context.font = `${weight} ${fontSize}px Arial`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    if (withBorder) {
      context.strokeStyle = '#ffffff';
      context.lineWidth = 8;
      context.lineJoin = 'round';
      context.miterLimit = 2;
      context.strokeText(text, centerX, centerY);
    }

    context.fillStyle = color;
    context.fillText(text, centerX, centerY);

    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ map: texture, depthTest: false });
    const sprite = new THREE.Sprite(material);
    sprite.position.set(x, y, z);

    // Maintain proper aspect ratio without over-stretching
    const aspectRatio = canvas.width / canvas.height;
    const baseWidth = size * 4;
    const baseHeight = size * 2;

    // Only scale width proportionally if canvas is wider
    if (aspectRatio > 2) {
      sprite.scale.set(baseWidth * (aspectRatio / 2), baseHeight, 1);
    } else {
      sprite.scale.set(baseWidth, baseHeight, 1);
    }

    sprite.renderOrder = 1;
    this.scene.add(sprite);
  }
}
