import { Component, OnInit, ElementRef, ViewChild, AfterViewInit, HostListener, Input, OnChanges, SimpleChanges } from '@angular/core';
import { trigger, transition, style, animate } from '@angular/animations';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { BarChart } from './charts/bar-chart';
import { LineChart } from './charts/line-chart';
import { PieChart } from './charts/pie-chart';

export interface ChartDataSeries {
  name: string;
  values: number[];
  color?: string;
}

export type ChartType = 'bar' | 'line' | 'pie' | 'donut';
export type ChartMode = '2d' | '3d';

export interface Chart3DConfig {
  title?: string;
  labels: string[];
  series: ChartDataSeries[];
  type?: ChartType;
  mode?: ChartMode;
  maxHeight?: number;
  barWidth?: number;
  barDepth?: number;
  spacing?: number;
  showInstructions?: boolean;
  backgroundColor?: string;
  showLegend?: boolean;
}

@Component({
  selector: 'app-chart-3d-threejs',
  templateUrl: './chart-3d-threejs.component.html',
  styleUrls: ['./chart-3d-threejs.component.css'],
  animations: [
    trigger('slideIn', [
      transition(':enter', [
        style({ transform: 'translateX(100%)', opacity: 0 }),
        animate('300ms ease-out', style({ transform: 'translateX(0)', opacity: 1 }))
      ]),
      transition(':leave', [
        animate('300ms ease-in', style({ transform: 'translateX(100%)', opacity: 0 }))
      ])
    ])
  ]
})
export class Chart3DThreejsComponent implements OnInit, AfterViewInit, OnChanges {
  @ViewChild('canvas3d', { static: false }) canvasRef!: ElementRef<HTMLCanvasElement>;

  @Input() chartData!: Chart3DConfig;

  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera | THREE.OrthographicCamera;
  private renderer!: THREE.WebGLRenderer;
  private controls!: OrbitControls;
  private defaultColors: string[] = [
    '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
    '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#14b8a6',
    '#6366f1', '#f43f5e', '#a855f7', '#0ea5e9', '#eab308'
  ];
  private raycaster = new THREE.Raycaster();
  private mouse = new THREE.Vector2();
  private hoveredMesh: THREE.Mesh | null = null;

  showInstructions = true;
  isRotating = false;
  selectedView = 'front';
  currentTool = 'rotate';
  hoveredButton = '';
  chartMode: ChartMode = '3d';
  chartType: ChartType = 'bar';
  visibleSeries: Set<number> = new Set();
  showLegendPanel = false;

  tooltipVisible = false;
  tooltipX = 0;
  tooltipY = 0;
  tooltipContent = '';
  tooltipSeriesName = '';
  tooltipColor = '#000';

  ngOnInit(): void {
    if (!this.chartData) {
      console.warn('Chart3D: No data provided, using demo data');
      this.chartData = this.getDefaultData();
    }

    this.chartMode = this.chartData.mode || '3d';
    this.chartType = this.chartData.type || 'bar';

    this.chartData.series.forEach((_, index) => {
      this.visibleSeries.add(index);
    });
  }

  ngAfterViewInit(): void {
    this.init3DChart();
    this.animate();
    this.selectedView = 'front';

    if (this.chartData.showInstructions !== false) {
      setTimeout(() => this.showInstructions = false, 5000);
    } else {
      this.showInstructions = false;
    }

    const canvas = this.canvasRef.nativeElement;
    canvas.addEventListener('mousemove', this.onMouseMove.bind(this));
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['chartData'] && !changes['chartData'].firstChange) {
      this.rebuildChart();
    }
  }

  private getDefaultData(): Chart3DConfig {
    return {
      title: 'Data Visualization',
      labels: ['Q1', 'Q2', 'Q3', 'Q4'],
      series: [
        { name: 'Series A', values: [10, 15, 13, 17] },
        { name: 'Series B', values: [8, 12, 15, 10] },
        { name: 'Series C', values: [5, 8, 10, 12] }
      ],
      showInstructions: true
    };
  }

  private rebuildChart(): void {
    if (!this.scene) return;

    while (this.scene.children.length > 0) {
      this.scene.remove(this.scene.children[0]);
    }

    this.init3DChart();
  }

  @HostListener('window:resize')
  onResize(): void {
    this.onWindowResize();
  }

  resetView(): void {
    this.selectedView = 'front';
    this.camera.position.set(0, 6, 22);
    this.camera.lookAt(0, 4, 0);
    this.controls.target.set(0, 4, 0);
    this.controls.update();
  }

  setView(view: string): void {
    this.selectedView = view;
    switch (view) {
      case 'front':
        this.camera.position.set(0, 6, 22);
        break;
      case 'top':
        this.camera.position.set(0, 25, 0);
        break;
      case 'side':
        this.camera.position.set(22, 6, 0);
        break;
      default:
        this.camera.position.set(15, 10, 15);
    }
    this.camera.lookAt(0, 4, 0);
    this.controls.target.set(0, 4, 0);
    this.controls.update();
  }

  toggleRotation(): void {
    this.isRotating = !this.isRotating;
  }

  setTool(tool: string): void {
    this.currentTool = tool;

    switch (tool) {
      case 'rotate':
        this.controls.enableRotate = true;
        this.controls.enablePan = false;
        this.controls.enableZoom = true;
        this.controls.mouseButtons = {
          LEFT: THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.PAN
        };
        break;
      case 'pan':
        this.controls.enableRotate = false;
        this.controls.enablePan = true;
        this.controls.enableZoom = true;
        this.controls.mouseButtons = {
          LEFT: THREE.MOUSE.PAN,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.ROTATE
        };
        break;
      case 'zoom':
        this.controls.enableRotate = false;
        this.controls.enablePan = false;
        this.controls.enableZoom = true;
        break;
    }
  }

  zoomIn(): void {
    const currentDistance = this.camera.position.distanceTo(this.controls.target);
    const newDistance = Math.max(currentDistance * 0.8, this.controls.minDistance);
    const direction = new THREE.Vector3().subVectors(this.camera.position, this.controls.target).normalize();
    this.camera.position.copy(this.controls.target).add(direction.multiplyScalar(newDistance));
    this.camera.updateProjectionMatrix();
  }

  zoomOut(): void {
    const currentDistance = this.camera.position.distanceTo(this.controls.target);
    const newDistance = Math.min(currentDistance * 1.2, this.controls.maxDistance);
    const direction = new THREE.Vector3().subVectors(this.camera.position, this.controls.target).normalize();
    this.camera.position.copy(this.controls.target).add(direction.multiplyScalar(newDistance));
    this.camera.updateProjectionMatrix();
  }

  downloadPNG(): void {
    const link = document.createElement('a');
    link.download = 'chart-3d.png';
    link.href = this.renderer.domElement.toDataURL('image/png');
    link.click();
  }

  setHover(button: string): void {
    this.hoveredButton = button;
  }

  clearHover(): void {
    this.hoveredButton = '';
  }

  private init3DChart(): void {
    const canvas = this.canvasRef.nativeElement;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    this.scene = new THREE.Scene();
    const bgColor = this.chartData.backgroundColor || '#ffffff';
    this.scene.background = new THREE.Color(bgColor);

    if (this.chartMode === '2d') {
      const aspect = width / height;
      const frustumSize = 12;
      this.camera = new THREE.OrthographicCamera(
        (frustumSize * aspect) / -2,
        (frustumSize * aspect) / 2,
        frustumSize / 2,
        frustumSize / -2,
        0.1,
        1000
      );
      this.camera.position.set(0, 4, 20);
      this.camera.lookAt(0, 4, 0);
    } else {
      this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
      this.camera.position.set(0, 6, 22);
      this.camera.lookAt(0, 4, 0);
    }

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 35;
    this.controls.maxPolarAngle = Math.PI / 2.2;
    this.controls.target.set(0, 4, 0);

    if (this.chartMode === '2d') {
      this.controls.enabled = false;
      this.isRotating = false;
    }

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
    this.scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.8);
    keyLight.position.set(10, 20, 10);
    keyLight.castShadow = true;
    keyLight.shadow.camera.left = -15;
    keyLight.shadow.camera.right = 15;
    keyLight.shadow.camera.top = 15;
    keyLight.shadow.camera.bottom = -15;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffffff, 0.3);
    fillLight.position.set(-10, 10, -10);
    this.scene.add(fillLight);

    switch (this.chartType) {
      case 'bar':
        const barChart = new BarChart(this.scene, this.chartData, this.visibleSeries);
        barChart.create();
        break;
      case 'line':
        const lineChart = new LineChart(this.scene, this.chartData, this.visibleSeries);
        lineChart.create();
        break;
      case 'pie':
      case 'donut':
        const pieChart = new PieChart(this.scene, this.chartData, this.visibleSeries, this.chartType);
        pieChart.create();
        break;
    }

    const floorGeometry = new THREE.PlaneGeometry(30, 20);
    const floorMaterial = new THREE.ShadowMaterial({ opacity: 0.08 });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  private animate = (): void => {
    requestAnimationFrame(this.animate);

    if (this.isRotating) {
      this.controls.autoRotate = true;
      this.controls.autoRotateSpeed = 2.0;
    } else {
      this.controls.autoRotate = false;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  onWindowResize(): void {
    const canvas = this.canvasRef.nativeElement;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (this.camera instanceof THREE.PerspectiveCamera) {
      this.camera.aspect = width / height;
    } else if (this.camera instanceof THREE.OrthographicCamera) {
      const aspect = width / height;
      const frustumSize = 12;
      this.camera.left = (frustumSize * aspect) / -2;
      this.camera.right = (frustumSize * aspect) / 2;
      this.camera.top = frustumSize / 2;
      this.camera.bottom = frustumSize / -2;
    }
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  dismissInstructions(): void {
    this.showInstructions = false;
  }

  onMouseMove(event: MouseEvent): void {
    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();

    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);

    const intersects = this.raycaster.intersectObjects(this.scene.children, true);

    let foundChartData = false;

    for (const intersect of intersects) {
      const intersectedObject = intersect.object as THREE.Mesh;

      if (intersectedObject.userData && intersectedObject.userData['chartData']) {
        if (this.hoveredMesh !== intersectedObject) {
          if (this.hoveredMesh) {
            this.hoveredMesh = null;
          }

          this.hoveredMesh = intersectedObject;

          this.tooltipSeriesName = intersectedObject.userData['seriesName'];
          this.tooltipContent = intersectedObject.userData['value'];
          this.tooltipColor = intersectedObject.userData['color'];
          this.tooltipX = event.clientX - rect.left;
          this.tooltipY = event.clientY - rect.top;
          this.tooltipVisible = true;
        } else {
          this.tooltipX = event.clientX - rect.left;
          this.tooltipY = event.clientY - rect.top;
        }
        foundChartData = true;
        break;
      }
    }

    if (!foundChartData) {
      this.hideTooltip();
    }
  }

  hideTooltip(): void {
    this.hoveredMesh = null;
    this.tooltipVisible = false;
  }

  toggleChartMode(): void {
    this.chartMode = this.chartMode === '2d' ? '3d' : '2d';
    this.chartData.mode = this.chartMode;
    this.rebuildChart();
  }

  setChartType(type: ChartType): void {
    this.chartType = type;
    this.rebuildChart();
  }

  toggleSeriesVisibility(index: number): void {
    if (this.visibleSeries.has(index)) {
      this.visibleSeries.delete(index);
    } else {
      this.visibleSeries.add(index);
    }
    this.rebuildChart();
  }

  isSeriesVisible(index: number): boolean {
    return this.visibleSeries.has(index);
  }

  toggleLegendPanel(): void {
    this.showLegendPanel = !this.showLegendPanel;
  }

  getSeriesColor(index: number, providedColor?: string): string {
    if (providedColor) return providedColor;
    return this.defaultColors[index % this.defaultColors.length];
  }
}
