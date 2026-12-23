import {TestBed} from '@angular/core/testing';
import {signal} from '@angular/core';
import {expect,it,vi} from 'vitest';
import {AuthService} from '../../../core/auth/auth.service';
import {RepairService} from '../../../core/services/repair.service';
import {ToastService} from '../../../core/services/toast.service';
import {Repair} from '../../../core/models/repair.model';
import {EditarArreglo} from './editar-arreglo';
it('edita desde un botón de arreglo activo, conserva pagos y oculta el acceso al revocar',async()=>{
 const u=signal({nombre_rol:'Recepción',permisos:['arreglos:gestionar','arreglos:editar']});
 const api={id_arreglo:7,descripcion:'Silicona',fecha_entrega:'2026-12-23',hora_entrega:'17:00:00',valor:'18000.00',pagado:'10000.00',nombre_estado:'En Proceso'};
 const actualizado={id:7,description:'Silicona y encaje',paid:10000,cost:45000,balance:35000,status:'en_proceso'};
 const guardar=vi.fn(async()=>actualizado);
 TestBed.configureTestingModule({providers:[{provide:AuthService,useValue:{user:u,canManage:()=>true}},
 {provide:RepairService,useValue:{detalleEdicion:async()=>api,guardarEdicion:guardar}},
 {provide:ToastService,useValue:{success:vi.fn()}}]});
 const f=TestBed.createComponent(EditarArreglo);f.componentRef.setInput('repair',{id:7,code:'R7',status:'en_proceso',clientName:'Prueba'} as Repair);f.detectChanges();
 const root=f.nativeElement as HTMLElement;const dialog=root.querySelector('dialog')!;
 dialog.showModal=()=>{dialog.open=true;};dialog.close=()=>{dialog.open=false;};
 root.querySelector<HTMLButtonElement>('button.editar-trigger')!.click();
 await f.whenStable();f.detectChanges();await f.whenStable();
 const desc=root.querySelector<HTMLTextAreaElement>('textarea')!;desc.value='Silicona y encaje';desc.dispatchEvent(new Event('input'));
 const precio=root.querySelector<HTMLInputElement>('input[name=precio]')!;precio.value='45000';precio.dispatchEvent(new Event('input'));
 root.querySelector('form')!.dispatchEvent(new Event('submit',{cancelable:true}));
 await f.whenStable();f.detectChanges();
 expect(guardar).toHaveBeenCalledExactlyOnceWith(7,expect.objectContaining({descripcion:'Silicona y encaje',precio:'45000'}));
 expect(dialog.open).toBe(false);u.set({nombre_rol:'Recepción',permisos:['arreglos:gestionar']});f.detectChanges();
 expect(root.querySelector('.editar-trigger')).toBeNull();
});
