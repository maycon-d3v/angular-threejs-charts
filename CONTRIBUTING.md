# Como Contribuir

Obrigado por considerar contribuir com o projeto! Aqui estão algumas dicas pra facilitar o processo.

## Setup do ambiente

1. Clone o repositório
```bash
git clone https://github.com/yourusername/angular-3d-chart.git
cd angular-3d-chart
```

2. Instala as dependências
```bash
npm install
```

3. Roda o projeto
```bash
npm start
```

Acessa `http://localhost:4200` pra ver o componente rodando.

## Estrutura do projeto

```
src/app/components/chart-3d-threejs/
├── chart-3d-threejs.component.ts    # Componente principal
├── chart-3d-threejs.component.html  # Template
├── chart-3d-threejs.component.css   # Estilos
└── charts/
    ├── base-chart.ts                # Classe base
    ├── bar-chart.ts                 # Gráfico de barras
    ├── line-chart.ts                # Gráfico de linhas
    └── pie-chart.ts                 # Pizza e donut
```

## Adicionando novos tipos de gráfico

1. Cria uma classe nova em `charts/` que estende `BaseChart`
2. Implementa o método `create()`
3. Adiciona o tipo no switch do componente principal
4. Atualiza a interface `ChartType`

Exemplo:

```typescript
// charts/scatter-chart.ts
import { BaseChart } from './base-chart';
import * as THREE from 'three';

export class ScatterChart extends BaseChart {
  create(): void {
    // sua lógica aqui
  }
}

// chart-3d-threejs.component.ts
case 'scatter':
  const scatterChart = new ScatterChart(this.scene, this.chartData, this.visibleSeries);
  scatterChart.create();
  break;
```

## Padrões de código

- Usa TypeScript com tipagem forte
- Sem console.log em produção
- Comentários em inglês no código
- README e docs em português (informal)
- Nomes de variáveis e funções em inglês

## Testando

Antes de abrir um PR:

1. Testa todos os tipos de gráfico (bar, line, pie, donut)
2. Testa modo 2D e 3D
3. Verifica se o build passa: `npm run build`
4. Testa no Chrome, Firefox e Safari se possível

## Reportando bugs

Abre uma issue com:
- Descrição do problema
- Passos pra reproduzir
- Screenshot/GIF se possível
- Versão do Angular e navegador

## Pull Requests

1. Fork o projeto
2. Cria uma branch (`git checkout -b feature/nova-feature`)
3. Faz commit das mudanças (`git commit -m 'Add nova feature'`)
4. Push pra branch (`git push origin feature/nova-feature`)
5. Abre um Pull Request

Descreve bem o que você mudou e por quê!

## Dúvidas?

Abre uma issue ou manda uma mensagem. Tô sempre disposto a ajudar!
