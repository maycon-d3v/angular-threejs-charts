import * as THREE from 'three';
import { BaseChart } from './base-chart';
import { Chart3DConfig } from '../chart-3d-threejs.component';

export class BarChart extends BaseChart {
  constructor(
    scene: THREE.Scene,
    chartData: Chart3DConfig,
    visibleSeries: Set<number>
  ) {
    super(scene, chartData, visibleSeries);
  }

  create(): void {
    const labels = this.chartData.labels;
    const visibleSeriesData = this.chartData.series.filter((_, index) =>
      this.visibleSeries.has(index)
    );

    if (visibleSeriesData.length === 0) return;

    const maxSum = Math.max(
      ...labels.map((_, i) =>
        visibleSeriesData.reduce((sum, s) => sum + (s.values[i] || 0), 0)
      )
    );
    const maxHeight = this.chartData.maxHeight || 8;
    const heightScale = maxHeight / maxSum;

    // Dynamic sizing based on number of labels to fit within view
    const maxWidth = 16; // Maximum width to use (leaves space for axes)
    const spacing = this.chartData.spacing || Math.max(1.5, Math.min(2.5, maxWidth / labels.length));
    const barWidth = this.chartData.barWidth || Math.min(1.2, spacing * 0.6);
    const barDepth =
      this.chartData.mode === '3d' ? (this.chartData.barDepth || Math.min(1.2, spacing * 0.6)) : 0.1;

    const centerOffset = Math.floor(labels.length / 2);

    labels.forEach((label, dateIndex) => {
      let cumulativeHeight = 0;

      visibleSeriesData.forEach((seriesItem) => {
        const originalIndex = this.chartData.series.indexOf(seriesItem);
        const value = seriesItem.values[dateIndex] || 0;
        const height = value * heightScale;

        if (height <= 0) return;

        const colorHex = this.getSeriesColor(originalIndex, seriesItem.color);
        const color = parseInt(colorHex.replace('#', ''), 16);

        const geometry = new THREE.BoxGeometry(barWidth, height, barDepth);
        const material = new THREE.MeshStandardMaterial({
          color: color,
          metalness: 0,
          roughness: 1,
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.x = (dateIndex - centerOffset) * spacing;
        mesh.position.y = cumulativeHeight + height / 2;
        mesh.position.z = 0;
        mesh.castShadow = true;
        mesh.receiveShadow = false;

        mesh.userData = {
          chartData: true,
          seriesName: seriesItem.name,
          label: labels[dateIndex],
          value: `${seriesItem.name}: ${value.toFixed(2)}`,
          color: colorHex,
        };

        this.scene.add(mesh);

        cumulativeHeight += height;
      });

      this.addTextLabel(
        label,
        (dateIndex - centerOffset) * spacing,
        -0.6,
        0,
        0.7,
        '#475569',
        'normal'
      );
    });

    if (this.chartData.title) {
      this.addTextLabel(
        this.chartData.title,
        0,
        maxHeight + 1.5,
        0,
        1.2,
        '#0f172a',
        'bold',
        true
      );
    }

    this.addAxes(maxHeight);
  }

  private addAxes(maxHeight: number): void {
    const yAxisGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-9.5, 0, 0),
      new THREE.Vector3(-9.5, 9, 0),
    ]);
    const yAxisMaterial = new THREE.LineBasicMaterial({
      color: 0x475569,
      linewidth: 2,
    });
    const yAxis = new THREE.Line(yAxisGeometry, yAxisMaterial);
    this.scene.add(yAxis);

    for (let i = 0; i <= 8; i += 2) {
      this.addTextLabel(i.toString(), -10.5, i, 0, 0.5, '#64748b', 'normal');

      if (i > 0) {
        const gridGeometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-9.5, i, 0),
          new THREE.Vector3(9.5, i, 0),
        ]);
        const gridMaterial = new THREE.LineBasicMaterial({
          color: 0x94a3b8,
          transparent: true,
          opacity: 0.3,
        });
        const gridLine = new THREE.Line(gridGeometry, gridMaterial);
        this.scene.add(gridLine);
      }
    }
  }
}
