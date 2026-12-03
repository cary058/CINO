const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.DEMO_MODE !== 'true') {
    throw new Error('The shared demo accounts can only be seeded in production when DEMO_MODE=true.');
  }
  console.log('🌱 Seeding SINO database...');

  const seedPassword = process.env.SEED_DEMO_PASSWORD;
  const passwordHash = seedPassword ? await bcrypt.hash(seedPassword, 10) : null;

  // 1. System Settings
  const settings = [
    { key: 'MINIMUM_AGE', value: '18', description: 'Минимальный допустимый возраст пользователя' },
    { key: 'DEFAULT_LANGUAGE', value: 'ru', description: 'Язык по умолчанию' },
    { key: 'ENABLE_AI', value: 'true', description: 'Главный выключатель (Kill Switch) для ИИ' },
    { key: 'ENABLE_HUMAN_SUPPORT', value: 'true', description: 'Главный выключатель для поддержки живыми людьми' },    { key: 'ENABLE_PROFESSIONAL_REGISTRATION', value: 'true', description: 'Приём заявок от специалистов' },
    { key: 'RETENTION_AI_DAYS', value: '90', description: 'Срок хранения диалогов с ИИ в днях' },
    { key: 'RETENTION_HUMAN_DAYS', value: '180', description: 'Срок хранения диалогов с людьми в днях' },
    { key: 'RETENTION_AUDIT_DAYS', value: '365', description: 'Срок хранения аудит-логов в днях' },
  ];

  for (const s of settings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: { value: s.value, description: s.description },
      create: s,
    });
  }

  // 2. Crisis Resources (Kazakhstan & Emergency)
  const crisisList = [
    {
      country: 'KZ',
      language: 'ru',
      resourceType: 'EMERGENCY',
      name: 'Единая служба экстренной помощи Казахстана',
      phone: '112',
      url: 'https://www.gov.kz',
      description: 'Бесплатный экстренный вызов при прямой угрозе жизни и здоровью (круглосуточно)',
      order: 1,
    },
    {
      country: 'KZ',
      language: 'ru',
      resourceType: 'HOTLINE',
      name: 'Национальная линия доверия по Казахстану',
      phone: '150',
      url: 'https://telefon150.kz',
      description: 'Анонимная и бесплатная психологическая помощь для детей и молодежи, круглосуточно',
      order: 2,
    },
    {
      country: 'KZ',
      language: 'ru',
      resourceType: 'HOTLINE',
      name: 'Единый контакт-центр психологической помощи 111',
      phone: '111',
      url: 'https://111.kz',
      description: 'Государственная линия поддержки по вопросам прав человека, безопасности и кризисных ситуаций',
      order: 3,
    },
    {
      country: 'KZ',
      language: 'ru',
      resourceType: 'CENTER',
      name: 'Республиканский научно-практический центр психического здоровья',
      phone: '+7 (727) 376-53-00',
      url: 'https://mentalcenter.kz',
      description: 'Консультации профильных специалистов в сфере психического здоровья',
      order: 4,
    },
  ];

  for (const c of crisisList) {
    const existing = await prisma.crisisResource.findFirst({ where: { name: c.name } });
    if (!existing) {
      await prisma.crisisResource.create({ data: c });
    }
  }

  // 4. Seed Accounts
  // A. Admin Bootstrap (SUPER_ADMIN)
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@sino.kz' },
    update: {},
    create: {
      email: 'admin@sino.kz',
      passwordHash,
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
      isEmailVerified: true,
      anonymousId: 'SINO-ADMIN-01',
      profile: {
        create: {
          displayName: 'Главный Администратор',
          themePreference: 'NIGHT',
          language: 'ru',
        }
      }
    }
  });

  // B. Moderator
  await prisma.user.upsert({
    where: { email: 'moderator@sino.kz' },
    update: {},
    create: {
      email: 'moderator@sino.kz',
      passwordHash,
      role: 'MODERATOR',
      status: 'ACTIVE',
      isEmailVerified: true,
      anonymousId: 'SINO-MOD-01',
      profile: {
        create: {
          displayName: 'Дежурный Модератор',
          themePreference: 'NIGHT',
          language: 'ru',
        }
      }
    }
  });

  // C. Coordinator
  const coordUser = await prisma.user.upsert({
    where: { email: 'coordinator@sino.kz' },
    update: {},
    create: {
      email: 'coordinator@sino.kz',
      passwordHash,
      role: 'COORDINATOR',
      status: 'ACTIVE',
      isEmailVerified: true,
      anonymousId: 'SINO-COORD-01',
      profile: {
        create: {
          displayName: 'Елена (Направляющий)',
          bio: 'Координатор службы поддержки СИНО',
          themePreference: 'NIGHT',
          language: 'ru',
        }
      }
    }
  });

  // E. Professional Psychologist
  await prisma.user.upsert({
    where: { email: 'psychologist@sino.kz' },
    update: {},
    create: {
      email: 'psychologist@sino.kz',
      passwordHash,
      role: 'PROFESSIONAL',
      status: 'ACTIVE',
      isEmailVerified: true,
      anonymousId: 'SINO-PRO-01',
      profile: {
        create: {
          displayName: 'Анна Сергеева',
          bio: 'Клинический психолог, КПТ-специалист',
          themePreference: 'NIGHT',
          language: 'ru',
        }
      },
      professionalProfile: {
        create: {
          displayName: 'Анна Сергеева',
          education: 'Магистратура клинической психологии, МГУ / КазНУ',
          qualification: 'Сертифицированный когнитивно-поведенческий психолог, стаж 7 лет',
          specializations: 'Тревожные расстройства, кризисные состояния, эмоциональное выгорание',
          registrationIdentifier: 'KZ-PSY-89421',
          verificationStatus: 'VERIFIED',
          verifiedBy: adminUser.id,
          verifiedAt: new Date(),
          availability: 'AVAILABLE',
          maxActiveConversations: 3,
          activeConversationsCount: 0,
        }
      }
    }
  });

  // F. Regular Test User
  const testUser = await prisma.user.upsert({
    where: { email: 'user@sino.kz' },
    update: {},
    create: {
      email: 'user@sino.kz',
      passwordHash,
      role: 'USER',
      status: 'ACTIVE',
      isEmailVerified: true,
      anonymousId: 'SINO-USER-01',
      profile: {
        create: {
          displayName: 'Гость',
          themePreference: 'NIGHT',
          language: 'ru',
        }
      },
      consents: {
        create: [
          { consentType: 'TERMS', documentVersion: '1.0' },
          { consentType: 'PRIVACY', documentVersion: '1.0' },
          { consentType: 'AI_ACKNOWLEDGEMENT', documentVersion: '1.0' },
          { consentType: 'LIMITATIONS', documentVersion: '1.0' },
          { consentType: 'HUMAN_RULES', documentVersion: '1.0' },
        ]
      }
    }
  });

  // Create a default initial AI Chat for test user matching the visual reference dialogue
  const existingChat = await prisma.aIChat.findFirst({ where: { userId: testUser.id } });
  if (!existingChat) {
    const aiChat = await prisma.aIChat.create({
      data: {
        userId: testUser.id,
        title: 'Первый разговор',
        mode: 'LISTENING',
      }
    });

    await prisma.aIMessage.createMany({
      data: [
        {
          chatId: aiChat.id,
          senderType: 'USER',
          content: 'Мне очень тяжело в последнее время. Я не знаю, что делать.',
          createdAt: new Date(Date.now() - 120000),
        },
        {
          chatId: aiChat.id,
          senderType: 'AI',
          content: 'Спасибо, что поделился(ась). Я слушаю тебя. Можешь рассказать подробнее, если хочешь. Я здесь.',
          createdAt: new Date(Date.now() - 90000),
        },
        {
          chatId: aiChat.id,
          senderType: 'USER',
          content: 'Я чувствую себя одиноко и никому не нужным(ой).',
          createdAt: new Date(Date.now() - 60000),
        },
        {
          chatId: aiChat.id,
          senderType: 'AI',
          content: 'Мне очень жаль, что тебе сейчас так больно. Ты важен(на), и твои чувства имеют значение. Давай попробуем вместе разобраться, что происходит?',
          createdAt: new Date(Date.now() - 30000),
        },
      ]
    });
  }

  console.log('✅ Seed completed successfully!');
  console.log('--- Local development accounts created with SEED_DEMO_PASSWORD ---');
  console.log('👑 Admin:        admin@sino.kz');
  console.log('🧭 Coordinator:  coordinator@sino.kz');  console.log('🎓 Psychologist: psychologist@sino.kz');
  console.log('🛡️ Moderator:    moderator@sino.kz');
  console.log('👤 Regular User: user@sino.kz');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

