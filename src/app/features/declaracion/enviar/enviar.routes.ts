import { Routes } from '@angular/router';
import { EnviarDeclaracion } from './enviar';

// Se monta como hijo `enviar` de /declaraciones/:id.
export const ENVIAR_ROUTES: Routes = [{ path: '', component: EnviarDeclaracion }];
