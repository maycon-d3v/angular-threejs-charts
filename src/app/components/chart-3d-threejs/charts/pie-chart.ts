import * as THREE from 'three';
import { BaseChart } from './base-chart';
import { Chart3DConfig, ChartType } from '../chart-3d-threejs.component';

export class PieChart extends BaseChart {
  private chartType: ChartType;

  constructor(
    scene: THREE.Scene,
    chartData: Chart3DConfig,
    visibleSeries: Set<number>,
    chartType: ChartType
  ) {
    super(scene, chartData, visibleSeries);
    this.chartType = chartType;
  }

  create(): void {
    const visibleSeriesData = this.chartData.series.filter((_, index) =>
      this.visibleSeries.has(index)
    );
    if (visibleSeriesData.length === 0) return;

    const total = visibleSeriesData.reduce(
      (sum, s) => sum + s.values.reduce((a, b) => a + b, 0),
      0
    );
    const radius = 5;
    const depth = this.chartData.mode === '3d' ? 1.2 : 0.15;
    const innerRadius = this.chartType === 'donut' ? 2.5 : 0;

    let currentAngle = -Math.PI / 2;

    visibleSeriesData.forEach((seriesItem) => {
      const originalIndex = this.chartData.series.indexOf(seriesItem);
      const value = seriesItem.values.reduce((a, b) => a + b, 0);
      const sliceAngle = (value / total) * Math.PI * 2;
      const colorHex = this.getSeriesColor(originalIndex, seriesItem.color);
      const color = parseInt(colorHex.replace('#', ''), 16);

      const shape = new THREE.Shape();

      if (this.chartType === 'donut') {
        shape.moveTo(
          Math.cos(currentAngle) * innerRadius,
          Math.sin(currentAngle) * innerRadius
        );
        shape.lineTo(
          Math.cos(currentAngle) * radius,
          Math.sin(currentAngle) * radius
        );
        shape.absarc(0, 0, radius, currentAngle, currentAngle + sliceAngle, false);
        shape.lineTo(
          Math.cos(currentAngle + sliceAngle) * innerRadius,
          Math.sin(currentAngle + sliceAngle) * innerRadius
        );
        shape.absarc(0, 0, innerRadius, currentAngle + sliceAngle, currentAngle, true);
      } else {
        shape.moveTo(0, 0);
        shape.lineTo(
          Math.cos(currentAngle) * radius,
          Math.sin(currentAngle) * radius
        );
        shape.absarc(0, 0, radius, currentAngle, currentAngle + sliceAngle, false);
        shape.lineTo(0, 0);
      }

      const extrudeSettings = {
        depth: depth,
        bevelEnabled: false,
      };

      const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
      const material = new THREE.MeshStandardMaterial({
        color: color,
        metalness: 0,
        roughness: 1,
        flatShading: true,
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.y = 4;
      mesh.castShadow = true;
      mesh.receiveShadow = false;

      const midAngle = currentAngle + sliceAngle / 2;
      const percentage = ((value / total) * 100).toFixed(1);

      mesh.userData = {
        chartData: true,
        seriesName: seriesItem.name,
        value: `${seriesItem.name}: ${value.toFixed(2)} (${percentage}%)`,
        color: colorHex,
      };

      this.scene.add(mesh);

      const labelRadius = this.chartType === 'donut'
        ? (radius + innerRadius) / 2
        : radius * 0.6;

      const labelX = Math.cos(midAngle) * labelRadius;
      const labelY = Math.sin(midAngle) * labelRadius;

      const labelText = `${percentage}%`;
      this.addTextLabel(
        labelText,
        labelX,
        4 + labelY,
        depth / 2,
        0.4,
        '#ffffff',
        'bold',
        true
      );

      currentAngle += sliceAngle;
    });

    if (this.chartData.title) {
      this.addTextLabel(
        this.chartData.title,
        0,
        8,
        0,
        1.0,
        '#0f172a',
        'bold',
        true
      );
    }
  }
}
