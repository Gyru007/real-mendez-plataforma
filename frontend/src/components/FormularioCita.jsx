import React, { useState, useEffect } from 'react';
import { getMedicos, agendarCita } from '../services/api'; // La ruta al servicio sigue siendo correcta
import { z } from 'zod';

// Definición del esquema de validación
const citaSchema = z.object({
  nombre_paciente: z.string().min(3, "El nombre debe tener al menos 3 caracteres"),
  email_paciente: z.string().email("Correo electrónico inválido"),
  telefono_paciente: z.string().min(8, "El teléfono debe tener al menos 8 dígitos"),
  fecha_cita: z.string().refine((val) => !isNaN(Date.parse(val)), "Fecha inválida"),
  motivo: z.string().min(10, "El motivo debe ser más descriptivo"),
  medico_id: z.number().positive("Debe seleccionar un médico")
});

const FormularioCita = () => {
  const [medicos, setMedicos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    nombre_paciente: '',
    email_paciente: '',
    telefono_paciente: '',
    fecha_cita: '',
    motivo: '',
    medico_id: ''
  });

  // Cargar médicos al montar el componente para llenar el select
  useEffect(() => {
    const fetchMedicos = async () => {
      try {
        const data = await getMedicos();
        setMedicos(data);
      } catch (error) {
        console.error("Error al cargar médicos:", error);
      }
    };
    fetchMedicos();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      // Aseguramos que el ID del médico sea un entero para el backend
      [name]: name === 'medico_id' ? (value ? parseInt(value, 10) : '') : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ type: '', message: '' });
    setErrors({});

    try {
      // Validar datos antes de enviar
      citaSchema.parse(formData);

      await agendarCita(formData);
      setStatus({ 
        type: 'success', 
        message: '¡Cita solicitada con éxito! Nos comunicaremos con usted a la brevedad.' 
      });
      // Limpiar formulario tras éxito
      setFormData({
        nombre_paciente: '',
        email_paciente: '',
        telefono_paciente: '',
        fecha_cita: '',
        motivo: '',
        medico_id: ''
      });
    } catch (error) {
      setStatus({ 
        type: 'error', 
        message: 'Ocurrió un error al procesar su solicitud. Intente nuevamente más tarde.' 
      });
      if (error instanceof z.ZodError) {
        const fieldErrors = {};
        error.errors.forEach(err => {
          fieldErrors[err.path[0]] = err.message;
        });
        setErrors(fieldErrors);
      } else {
        setStatus({ 
          type: 'error', 
          message: 'Ocurrió un error al procesar su solicitud. Intente nuevamente más tarde.' 
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="appointment-section" id="agendar">
      <h2>Reserva tu Cita Online</h2>
      {status.message && (
        <div className={`alert alert-${status.type}`}>
          {status.message}
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="premium-form">
        <input type="text" name="nombre_paciente" placeholder="Nombre completo" value={formData.nombre_paciente} onChange={handleChange} required />
        {errors.nombre_paciente && <span className="error-text">{errors.nombre_paciente}</span>}
        
        <input type="email" name="email_paciente" placeholder="Correo electrónico" value={formData.email_paciente} onChange={handleChange} required />
        {errors.email_paciente && <span className="error-text">{errors.email_paciente}</span>}
        
        <input type="tel" name="telefono_paciente" placeholder="Teléfono de contacto" value={formData.telefono_paciente} onChange={handleChange} required />
        {errors.telefono_paciente && <span className="error-text">{errors.telefono_paciente}</span>}
        
        <input type="datetime-local" name="fecha_cita" value={formData.fecha_cita} onChange={handleChange} required />
        {errors.fecha_cita && <span className="error-text">{errors.fecha_cita}</span>}
        
        <select name="medico_id" value={formData.medico_id} onChange={handleChange} required>
          <option value="">Seleccione un médico / especialidad</option>
          {Array.isArray(medicos) && medicos.map(medico => (
            <option key={medico.id} value={medico.id}>
              {medico.nombre} - {medico.especialidad?.nombre || 'General'}
            </option>
          ))}
        </select>
        {errors.medico_id && <span className="error-text">{errors.medico_id}</span>}
        
        <textarea name="motivo" placeholder="Describa brevemente el motivo de su consulta" value={formData.motivo} onChange={handleChange} required />
        {errors.motivo && <span className="error-text">{errors.motivo}</span>}
        
        <button type="submit" disabled={loading} className="btn-cta">
          {loading ? 'Procesando...' : 'Solicitar Agendamiento'}
        </button>
      </form>
    </section>
  );
};

export default FormularioCita;