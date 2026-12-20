import { Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

export const routes: Routes = [
  {
    path: '',
    component: TabsPage,
    children: [
      {
        path: '',
        redirectTo: 'bienvenida',
        pathMatch: 'full',
      },
      {
        path: 'loteria/:tipo',
        loadComponent: () =>
          import('../pages/loteria/loteria.page').then((m) => m.LoteriaPage),
      },
      {
        path: 'bienvenida',
        loadComponent: () =>
          import('../pages/bienvenida/bienvenida.page').then(
            (m) => m.BienvenidaPage
          ),
      }
    ],
  },
  {
    path: '',
    redirectTo: 'loteria',
    pathMatch: 'full',
  },
];
