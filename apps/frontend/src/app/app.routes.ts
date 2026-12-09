import { Route } from '@angular/router';

export const appRoutes: Route[] = [
  {
    path: '',
    loadComponent: () =>
      import('./features/hello/hello.page').then((m) => m.HelloPage),
  },
  { path: '**', redirectTo: '' },
];
