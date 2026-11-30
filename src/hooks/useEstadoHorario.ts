import { useEffect, useState } from 'react';
import { evaluarHorario, milisegundosHastaProximoMinuto, type EstadoHorario } from '../utils/horarioAtencion';

export function useEstadoHorario(horario?: string): EstadoHorario {
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const programar = () => {
      timer = setTimeout(() => {
        setAhora(Date.now());
        programar();
      }, milisegundosHastaProximoMinuto());
    };
    programar();
    return () => clearTimeout(timer);
  }, []);

  return evaluarHorario(horario, new Date(ahora));
}
