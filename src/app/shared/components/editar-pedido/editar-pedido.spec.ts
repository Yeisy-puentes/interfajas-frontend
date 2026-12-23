import {TestBed} from '@angular/core/testing';
import {signal} from '@angular/core';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController,provideHttpClientTesting} from '@angular/common/http/testing';
import {expect,it,vi} from 'vitest';
import {AuthService} from '../../../core/auth/auth.service';
import {ToastService} from '../../../core/services/toast.service';
import {EditarPedido} from './editar-pedido';
it('edita pedido con permiso, precio unitario e importe abonado',async()=>{
 const u=signal({nombre_rol:'Ventas',permisos:['pedidos:gestionar','pedidos:editar']});
 TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),
 {provide:AuthService,useValue:{user:u,canManage:()=>true}},{provide:ToastService,useValue:{success:vi.fn()}}]});
 const f=TestBed.createComponent(EditarPedido);const h=TestBed.inject(HttpTestingController);
 for(const [k,v] of Object.entries({id:'13',cliente:2,numero:'99',estado:'Pendiente'}))f.componentRef.setInput(k,v);
 f.detectChanges();const root=f.nativeElement as HTMLElement;const dialog=root.querySelector('dialog')!;
 dialog.showModal=()=>{dialog.open=true;};dialog.close=()=>{dialog.open=false;};root.querySelector<HTMLButtonElement>('button.editar-trigger')!.click();
 h.expectOne(r=>r.url.endsWith('/pedidos-productos/clientes/2')&&r.params.get('pedido')==='13').flush({pedidos:[{id:'13',estado:'Pendiente',observaciones:'Nota',precio_unitario:'20000.00',cantidad:2,prevista:'2026-12-23',hora:'17:00',descuento:'5000.00',pagado:'10000.00'}]});
 await f.whenStable();f.detectChanges();await f.whenStable();
 const precio=root.querySelector<HTMLInputElement>('input[name=precio]')!;precio.value='25000';precio.dispatchEvent(new Event('input'));
 const nota=root.querySelector<HTMLTextAreaElement>('textarea')!;nota.value='Cambiar detalle';nota.dispatchEvent(new Event('input'));
 root.querySelector('form')!.dispatchEvent(new Event('submit',{cancelable:true}));
 const req=h.expectOne(r=>r.method==='PATCH'&&r.url.endsWith('/pedidos-productos/13/edicion'));
 expect(req.request.body).toMatchObject({precio:'25000',observaciones:'Cambiar detalle'});
 req.flush({});await f.whenStable();f.detectChanges();
 expect(dialog.open).toBe(false);u.set({nombre_rol:'Ventas',permisos:['pedidos:gestionar']});f.detectChanges();
 expect(root.querySelector('.editar-trigger')).toBeNull();h.verify();
});
