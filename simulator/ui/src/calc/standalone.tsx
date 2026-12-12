import { render } from 'preact';
import { CalcWindow } from './CalcWindow';
import { Picker as CalcPicker } from './Picker';
import { byId, calcId, calcFull } from './state';
import { dialog } from '@/state/ui';
import './standalone.css';
export function mountCalculator() {
  document.body.classList.add('calc-site');
  document.title = 'Adigun Spice calculators';
  const id = new URLSearchParams(location.search).get('c') || 'all';
  calcId.value = byId(id) ? id : 'all';
  calcFull.value = true;
  dialog.value = 'calc';
  function CalculatorSurface() { return dialog.value === 'calcpick' ? <CalcPicker /> : <CalcWindow />; }
  render(<CalculatorSurface />,document.getElementById('app')!);
}
