import {Component,computed,ElementRef,inject,input,output,signal,viewChild} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {HttpClient} from '@angular/common/http';
import {firstValueFrom} from 'rxjs';
import {environment} from '../../../../environments/environment';
import {AuthService} from '../../../core/auth/auth.service';
import {ToastService} from '../../../core/services/toast.service';
import {apiErrorMessage} from '../../../core/utils/http-error';
import {CopCurrencyPipe} from '../../pipes/cop-currency.pipe';
type PedidoEditable={id:string;numero:string;estado:string;entrega:string|null;observaciones:string|null;
 prevista:string|null;hora:string|null;precio_unitario:string|null;cantidad:number;descuento:string|null;pagado:string;saldo:string|null;producto:string|null};
const activos=['Pendiente','En confección','Listo'];
@Component({selector:'app-editar-pedido',imports:[FormsModule,CopCurrencyPipe],templateUrl:'./editar-pedido.html',styleUrl:'../editar-arreglo/editar-arreglo.css'})
export class EditarPedido {
 private readonly auth=inject(AuthService);
 private readonly http=inject(HttpClient);
 private readonly toast=inject(ToastService);
 readonly id=input.required<string>();
 readonly cliente=input.required<string|number>();
 readonly numero=input.required<string>();
 readonly estado=input.required<string|null>();
 readonly compacto=input(false);
 readonly aplicado=output<void>();
 private readonly editor=viewChild<ElementRef<HTMLDialogElement>>('editor');
 protected readonly permitido=computed(()=>{
  const u=this.auth.user?.();return this.auth.canManage('pedidos') &&
    (u?.nombre_rol==='Superadministrador'||!!u?.permisos?.includes('pedidos:editar')) && activos.includes(this.estado()||'');
 });
 protected readonly dato=signal<PedidoEditable|null>(null);
 protected readonly cargando=signal(false);
 protected readonly guardando=signal(false);
 protected readonly error=signal('');
 protected nota='';protected fecha='';protected hora='';protected precio='';
 protected get unitario():number|null{const precio=this.precio.trim().replace(',','.');return /^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/.test(precio)?Number(precio):null;}
 protected get total():number|null{return this.unitario===null||!this.dato()?null:Math.round(this.unitario*100)*Number(this.dato()!.cantidad)/100;}
 protected get saldo():number|null{return this.total===null||!this.dato()?null:(Math.round(this.total*100)-Math.round(Number(this.dato()!.descuento??0)*100)-Math.round(Number(this.dato()!.pagado)*100))/100;}
 protected async abrir():Promise<void>{
  if(!this.permitido()||this.guardando()||this.cargando())return;
  this.dato.set(null);this.error.set('');this.cargando.set(true);this.editor()?.nativeElement.showModal();
  try{
   const r=await firstValueFrom(this.http.get<{pedidos:PedidoEditable[]}>(environment.apiUrl+'/pedidos-productos/clientes/'+this.cliente(),{params:{pedido:this.id()}}));
   if(!this.editor()?.nativeElement.open)return;
   const p=r.pedidos.find(p=>String(p.id)===this.id());
   if(!p||p.entrega||!activos.includes(p.estado)){this.error.set('El pedido ya no está activo.');return;}
   this.nota=p.observaciones??'';this.fecha=p.prevista??'';this.hora=p.hora??'';this.precio=p.precio_unitario==null?'':String(p.precio_unitario);this.dato.set(p);
  }catch(e){this.error.set(apiErrorMessage(e,'No se pudo cargar el pedido.'));}
  finally{this.cargando.set(false);}
 }
 protected cerrar(){if(!this.guardando()){this.editor()?.nativeElement.close();this.dato.set(null);}}
 protected cancelar(e:Event){e.preventDefault();e.stopPropagation();this.cerrar();}
 protected async guardar(){
  const p=this.dato();if(!p||!this.permitido()||this.guardando())return;
  const data:Record<string,unknown>={esperado:{observaciones:p.observaciones??'',prevista:p.prevista,hora:p.hora,precio:p.precio_unitario==null?null:String(p.precio_unitario),cantidad:p.cantidad,descuento:String(p.descuento??'0'),estado:p.estado}};
  if(this.nota.trim()!==(p.observaciones??''))data['observaciones']=this.nota.trim();
  if(this.fecha!==(p.prevista??'')||this.hora!==(p.hora??'')){
   if(!this.fecha||!this.hora){this.error.set('Ingresa fecha y hora de entrega.');return;}
   data['prevista']=this.fecha;data['hora']=this.hora;
  }
  if(this.precio.trim()!==(p.precio_unitario==null?'':String(p.precio_unitario))){
   if(this.saldo===null||this.saldo<0){this.error.set('El nuevo total debe cubrir el descuento y los pagos.');return;}
   data['precio']=this.precio.trim().replace(',','.');
  }
  if(Object.keys(data).length===1){this.cerrar();return;}
  this.guardando.set(true);this.error.set('');
  try{
   await firstValueFrom(this.http.patch(environment.apiUrl+'/pedidos-productos/'+p.id+'/edicion',data));
   this.toast.success('Pedido actualizado. Los pagos se conservaron.');this.editor()?.nativeElement.close();this.dato.set(null);this.aplicado.emit();
  }catch(e){this.error.set(apiErrorMessage(e,'No se pudo actualizar el pedido.'));}
  finally{this.guardando.set(false);}
 }
}
