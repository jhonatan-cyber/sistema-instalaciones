"use client";
import { useRouter, useParams } from 'next/navigation';
import { useVehiculos, updateVehiculo } from '@/hooks/use-vehicles';
import { useState, useEffect } from 'react';

export default function EditVehiclePage() {
  const router = useRouter();
  const params = useParams();
  const { vehiculos, isLoading } = useVehiculos();
  const [form, setForm] = useState({ placa: '', marca: '', modelo: '', anio: '', color: '', descripcion: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isLoading && vehiculos) {
      const v = vehiculos.find((v) => v.id === params.id);
      if (v) {
        setForm({
          placa: v.placa || '',
          marca: v.marca || '',
          modelo: v.modelo || '',
          anio: v.anio ? String(v.anio) : '',
          color: v.color || '',
          descripcion: v.descripcion || ''
        });
      }
    }
  }, [isLoading, vehiculos, params.id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateVehiculo(params.id as string, { ...form, anio: form.anio ? Number(form.anio) : null });
      router.push('/vehicles');
    } catch (err) {
      alert('Error al actualizar vehículo');
    } finally {
      setLoading(false);
    }
  };

  if (isLoading) return <div>Cargando...</div>;

  return (
    <form onSubmit={handleSubmit} className="max-w-md mx-auto mt-8 space-y-4">
      <h2 className="text-xl font-bold">Editar Vehículo</h2>
      <input name="placa" placeholder="Placa" value={form.placa} onChange={handleChange} required className="input input-bordered w-full" />
      <input name="marca" placeholder="Marca" value={form.marca} onChange={handleChange} required className="input input-bordered w-full" />
      <input name="modelo" placeholder="Modelo" value={form.modelo} onChange={handleChange} required className="input input-bordered w-full" />
      <input name="anio" placeholder="Año" value={form.anio} onChange={handleChange} type="number" className="input input-bordered w-full" />
      <input name="color" placeholder="Color" value={form.color} onChange={handleChange} className="input input-bordered w-full" />
      <input name="descripcion" placeholder="Descripción" value={form.descripcion} onChange={handleChange} className="input input-bordered w-full" />
      <button type="submit" className="btn btn-primary w-full" disabled={loading}>{loading ? 'Guardando...' : 'Guardar'}</button>
    </form>
  );
}
