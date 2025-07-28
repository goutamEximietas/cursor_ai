'use strict';

const {
  hash: hashingAl,
  encrypt: encryptionAlgoExsi,
} = require('../../utils/encryption.utils');

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      // 1. Add new column for emailHash
      await queryInterface.addColumn(
        'Applications',
        'emailHash',
        {
          type: Sequelize.STRING,
          allowNull: true,
          unique: false,
        },
        { transaction },
      );

      // 2. Change email column to TEXT for encrypted values
      await queryInterface.changeColumn(
        'Applications',
        'email',
        {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        { transaction },
      );

      // 3. Fetch existing Applications with email
      const [Applications] = await queryInterface.sequelize.query(
        `SELECT "candidateID", "email" FROM "Applications" WHERE "email" IS NOT NULL`,
        { transaction },
      );

      // 4. Encrypt + hash emails
      for (const candidate of Applications) {
        const encrypted = encryptionAlgoExsi(candidate.email);
        const hashed = hashingAl(candidate.email);

        await queryInterface.sequelize.query(
          `UPDATE "Applications"
           SET "email" = :encrypted, "emailHash" = :hashed
           WHERE "candidateID" = :candidateID`,
          {
            replacements: {
              encrypted,
              hashed,
              candidateID: candidate.candidateID,
            },
            transaction,
          },
        );
      }

      await transaction.commit();
      console.log('✅ Email encryption and hashing completed successfully.');
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Migration failed:', error);
      throw error;
    }
  },

  down: async (queryInterface: any, Sequelize: any) => {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.removeColumn('Applications', 'emailHash', {
        transaction,
      });

      await queryInterface.changeColumn(
        'Applications',
        'email',
        {
          type: Sequelize.STRING,
          allowNull: true,
          unique: false,
        },
        { transaction },
      );

      await transaction.commit();
      console.log('✅ Rollback completed.');
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Rollback failed:', error);
      throw error;
    }
  },
};
