import { inject } from "@angular/core";
import { CanActivateFn, Router} from "@angular/router";

export const authguardGuard: CanActivateFn = () =>{
    const redirect = inject(Router)
    const sesionActiva = localStorage.getItem('sesion_activa');

  

   if (sesionActiva === 'true') {
        return true; 

    }else {
      
      return redirect.navigate(['/login']);
    }
  }
   