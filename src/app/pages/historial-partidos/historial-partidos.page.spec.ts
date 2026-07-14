import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HistorialPartidosPage } from './historial-partidos.page';

describe('HistorialPartidosPage', () => {
  let component: HistorialPartidosPage;
  let fixture: ComponentFixture<HistorialPartidosPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(HistorialPartidosPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
