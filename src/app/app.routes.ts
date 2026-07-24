import { Routes } from '@angular/router';
import { authguardGuard } from './guard/authguard-guard';

export const routes: Routes = [
    {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
  {
    path: 'home',
    loadComponent: () => import('./pages/home/home.page').then((m) => m.HomePage),
  },
    {
    path: 'login',
    loadComponent: () => import('./pages/login/login.page').then( m => m.LoginPage)
  },
  {
    path: 'ingresos',
    loadComponent: () => import('./pages/ingresos/ingresos.page').then( m => m.IngresosPage),
  },
  {
    path: 'historial',
    loadComponent: () => import('./pages/historial/historial.page').then( m => m.HistorialPage),
  },
  {
    path: 'egresos',
    loadComponent: () => import('./pages/egresos/egresos.page').then( m => m.EgresosPage),
  },
  {
    path: 'temporadas',
    loadComponent: () => import('./pages/temporadas/temporadas.page').then( m => m.TemporadasPage),
    canMatch: [authguardGuard] // Use canMatch for guards in modern Angular
  },
  {
    path: 'partidos',
    loadComponent: () => import('./pages/partidos/partidos.page').then( m => m.PartidosPage),
    canMatch: [authguardGuard] // Use canMatch for guards in modern Angular

  },
  {
    path: 'configuraciones',
    loadComponent: () => import('./pages/configuraciones/configuraciones.page').then( m => m.ConfiguracionesPage),
    canMatch: [authguardGuard] // Use canMatch for guards in modern Angular

  },
  {
    path: 'historial-admin',
    loadComponent: () => import('./pages/historial-admin/historial-admin.page').then( m => m.HistorialAdminPage),
    canMatch: [authguardGuard] // Use canMatch for guards in modern Angular
  },
  {
    path: 'clubs',
    loadComponent: () => import('./pages/clubs/clubs.page').then( m => m.ClubsPage)
  },

];

