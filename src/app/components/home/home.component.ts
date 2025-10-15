import { Component } from '@angular/core';
import { Chart3DConfig } from '../chart-3d-threejs/chart-3d-threejs.component';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent {
  exampleChartData: Chart3DConfig = {
    title: 'Regional Sales Performance (2024)',
    type: 'bar',
    mode: '3d',
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
    series: [
      { name: 'North America', values: [120, 145, 138, 160, 155, 172, 165, 180] },
      { name: 'Europe', values: [95, 112, 128, 115, 132, 125, 140, 135] },
      { name: 'Asia Pacific', values: [78, 92, 105, 118, 110, 125, 130, 145] },
      { name: 'Latin America', values: [45, 52, 58, 62, 68, 75, 72, 80] },
      { name: 'Middle East', values: [32, 38, 42, 48, 52, 58, 55, 62] }
    ],
    maxHeight: 10,
    showInstructions: false
  };
}
