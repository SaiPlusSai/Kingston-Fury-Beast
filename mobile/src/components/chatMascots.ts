import type { ImageSourcePropType } from 'react-native';

export type MascotId = 'kuntur' | 'zeo';
export const mascotIds: readonly MascotId[] = ['kuntur', 'zeo'];

export const chatMascots: Record<
  MascotId,
  {
    name: string;
    animal: string;
    greeting: string;
    avatar: ImageSourcePropType;
  }
> = {
  kuntur: {
    name: 'Kuntur',
    animal: 'Cóndor',
    greeting:
      '¡Hola! Soy Kuntur, tu guardián ciudadano de HALO La Paz. Puedo ayudarte a reportar un incidente o consultar el estado de tus reportes.',
    avatar: require('../../assets/chat/kuntur.png'),
  },
  zeo: {
    name: 'Zeo',
    animal: 'Cebra',
    greeting:
      '¡Hola! Soy Zeo, la cebra educadora de La Paz. Puedo ayudarte a reportar incidentes viales y consultar tus reportes.',
    avatar: require('../../assets/chat/zeo.png'),
  },
};
