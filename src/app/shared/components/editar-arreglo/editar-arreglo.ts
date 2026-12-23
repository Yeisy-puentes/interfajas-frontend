import {Component, computed, ElementRef, inject, input, output, signal, viewChild} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {AuthService} from '../../../core/auth/auth.service';
import {Repair} from '../../../core/models/repair.model';
import {ApiArreglo} from '../../../core/models/api.model';
import {RepairService} from '../../../core/services/repair.service';
import {ToastService} from '../../../core/services/toast.service';
import {apiErrorMessage} from '../../../core/utils/http-error';
import {CopCurrencyPipe} from '../../pipes/cop-currency.pipe';

@Component({
 selector:'app-editar-arreglo',
 imports:[FormsModule,CopCurrencyPipe],
 templateUrl:'./editar-arreglo.html',
 styleUrl:'./editar-arreglo.css'
})
export class EditarArreglo {
 private readonly auth=inject(AuthService);
 private readonly service=inject(RepairService);
 private readonly toast=inject(ToastService);
 readonly repair=input.required<Repair>();
 readonly compacto=input(false);
 readonly aplicado=output<Repair>();
 private readonly dialog=viewChild<ElementRef<HTMLDialogElement>>('editor');
 protected readonly permitido=computed(()=>this.precioPermitido() &&
   !this.repair().estadoVisible && !this.repair().fechaRealEntrega &&
   ['pendiente','en_proceso','listo'].includes(this.repair().status));
 protected readonly precioPermitido=computed(()=>{
   const u=this.auth.user?.();
   return this.auth.canManage('arreglos') && (u?.nombre_rol==='Superadministrador'||!!u?.permisos?.includes('arreglos:editar'));
 });
 protected readonly original=signal<ApiArreglo|null>(null);
 protected readonly cargando=signal(false);
 protected readonly guardando=signal(false);
 protected readonly error=signal('');
 protected descripcion='';
 protected fecha='';
 protected hora='';
 protected precio='';
 protected readonly pagado=computed(()=>Number(this.original()?.pagado??0));
 protected get nuevoSaldo():number|null {
   const valor=this.precio.trim().replace(',','.');
   return /^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/.test(valor) ? Number(valor)-this.pagado() : null;
 }
 private esperado(o:ApiArreglo){
   return {descripcion:o.descripcion??'',fecha_entrega:o.fecha_entrega?.slice(0,10)||null,
     hora_entrega:o.hora_entrega??null,precio:o.valor==null?null:String(o.valor),estado:o.nombre_estado};
 }
 protected async abrir():Promise<void>{
   if(!this.permitido()||this.cargando()||this.guardando())return;
   this.original.set(null);this.error.set('');this.cargando.set(true);
   this.dialog()?.nativeElement.showModal();
   try {
    const o=await this.service.detalleEdicion(this.repair().id);
    if(!this.dialog()?.nativeElement.open)return;
    if(o.fecha_real_entrega||o.estado_visible||!['Pendiente','En Proceso','En Taller','Listo'].includes(o.nombre_estado)){
      this.error.set('El arreglo ya no está activo. Actualiza el listado.');return;
    }
    this.descripcion=o.descripcion??'';this.fecha=o.fecha_entrega?.slice(0,10)||'';
    this.hora=o.hora_entrega?.slice(0,5)||'';this.precio=o.valor==null?'':String(o.valor);
    this.original.set(o);
   }catch(e){this.error.set(apiErrorMessage(e,'No se pudo cargar el arreglo.'));}
   finally{this.cargando.set(false);}
 }
 protected cerrar():void{
   if(this.guardando())return;
   this.dialog()?.nativeElement.close();this.original.set(null);
 }
 protected cancelar(e:Event):void {e.preventDefault();e.stopPropagation();this.cerrar();}
 protected async guardar():Promise<void>{
   const o=this.original();
   if(!o||!this.permitido()||this.guardando())return;
   const datos:Record<string,unknown>={esperado:this.esperado(o)};
   if(this.descripcion.trim()!==(o.descripcion??'')){
     if(!this.descripcion.trim()||this.descripcion.length>12000){this.error.set('Escribe una descripción válida.');return;}
     datos['descripcion']=this.descripcion.trim();
   }
   if(this.fecha!==(o.fecha_entrega?.slice(0,10)||'')||this.hora!==(o.hora_entrega?.slice(0,5)||'')){
     if(!this.fecha||!this.hora){this.error.set('Ingresa fecha y hora de entrega.');return;}
     datos['fecha_entrega']=this.fecha;datos['hora_entrega']=this.hora;
   }
   if(this.precioPermitido()&&this.precio.trim()!==(o.valor==null?'':String(o.valor))){
     const precio=this.precio.trim().replace(',','.');
     if(this.nuevoSaldo===null||this.nuevoSaldo<0){this.error.set('Ingresa un precio válido, no menor a lo ya pagado.');return;}
     datos['precio']=precio;
   }
   if(Object.keys(datos).length===1){this.cerrar();return;}
   this.guardando.set(true);this.error.set('');
   try{
     const actualizado=await this.service.guardarEdicion(o.id_arreglo,datos);
     this.toast.success('Arreglo actualizado. Los pagos se conservaron.');
     this.dialog()?.nativeElement.close();this.original.set(null);this.aplicado.emit(actualizado);
   }catch(e){this.error.set(apiErrorMessage(e,'No se pudo actualizar el arreglo.'));}
   finally{this.guardando.set(false);}
 }
}
