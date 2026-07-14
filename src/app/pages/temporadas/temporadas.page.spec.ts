import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TemporadasPage } from './temporadas.page';

describe('TemporadasPage', () => {
  let component: TemporadasPage;
  let fixture: ComponentFixture<TemporadasPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(TemporadasPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
