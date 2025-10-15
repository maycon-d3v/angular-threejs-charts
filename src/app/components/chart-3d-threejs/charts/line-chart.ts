import * as THREE from 'three';
import { BaseChart } from './base-chart';
import { Chart3DConfig } from '../chart-3d-threejs.component';

export class LineChart extends BaseChart {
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

    const maxValue = Math.max(...visibleSeriesData.flatMap((s) => s.values));
    const maxHeight = this.chartData.maxHeight || 8;
    const heightScale = maxHeight / maxValue;

    // Dynamic spacing based on number of labels to fit within view
    const maxWidth = 16; // Maximum width to use (leaves space for axes)
    const spacing = this.chartData.spacing || Math.max(1.5, Math.min(2.5, maxWidth / labels.length));

    const centerOffset = Math.floor(labels.length / 2);

    visibleSeriesData.forEach((seriesItem, visibleIndex) => {
      const originalIndex = this.chartData.series.indexOf(seriesItem);
      const colorHex = this.getSeriesColor(originalIndex, seriesItem.color);
      const colorNum = parseInt(colorHex.replace('#', ''), 16);
      const points: THREE.Vector3[] = [];

      labels.forEach((label, index) => {
        const value = seriesItem.values[index] || 0;
        const height = value * heightScale;
        const x = (index - centerOffset) * spacing;
        points.push(
          new THREE.Vector3(
            x,
            height,
            visibleIndex * 0.5 - visibleSeriesData.length * 0.25
          )
        );
      });

      const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
      const lineMaterial = new THREE.LineBasicMaterial({
        color: colorNum,
        linewidth: 3,
      });
      const line = new THREE.Line(lineGeometry, lineMaterial);
      this.scene.add(line);

      points.forEach((point, idx) => {
        const sphereGeometry = new THREE.SphereGeometry(0.2, 16, 16);
        const sphereMaterial = new THREE.MeshStandardMaterial({
          color: colorNum,
          metalness: 0,
          roughness: 1,
        });
        const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
        sphere.position.copy(point);
        sphere.castShadow = true;

        sphere.userData = {
          chartData: true,
          seriesName: seriesItem.name,
          label: labels[idx],
          value: `${seriesItem.name} (${labels[idx]}): ${seriesItem.values[
            idx
          ].toFixed(2)}`,
          color: colorHex,
        };

        this.scene.add(sphere);
      });

      labels.forEach((label, index) => {
        if (visibleIndex === 0) {
          const x = (index - centerOffset) * spacing;
          this.addTextLabel(label, x, -0.6, 0, 0.7, '#475569', 'normal');
        }
      });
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
