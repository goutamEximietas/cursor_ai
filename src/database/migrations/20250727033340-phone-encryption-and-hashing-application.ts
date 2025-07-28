'use strict';

const {
  hash: hashingAlg,
  encrypt: encryptionAlg,
} = require('../../utils/encryption.utils');

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      // 1. Add new column for phoneHash
      await queryInterface.addColumn(
        'Applications',
        'phoneHash',
        {
          type: Sequelize.STRING,
          allowNull: true,
          unique: false,
        },
        { transaction },
      );

      // 2. Change phone column to TEXT for encryption
      await queryInterface.changeColumn(
        'Applications',
        'phone',
        {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        { transaction },
      );

      // 3. Fetch existing candidate phone numbers
      const [Applications] = await queryInterface.sequelize.query(
        `SELECT "candidateID", "phone" FROM "Applications" WHERE "phone" IS NOT NULL`,
        { transaction },
      );

      // 4. Encrypt + hash and update
      for (const candidate of Applications) {
        const encrypted = encryptionAlg(candidate.phone);
        const hashed = hashingAlg(candidate.phone);

        await queryInterface.sequelize.query(
          `UPDATE "Applications"
           SET "phone" = :encrypted, "phoneHash" = :hashed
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
      console.log('✅ Phone encryption and hashing completed successfully.');
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Migration failed:', error);
      throw error;
    }
  },

  down: async (queryInterface: any, Sequelize: any) => {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.removeColumn('Applications', 'phoneHash', {
        transaction,
      });

      await queryInterface.changeColumn(
        'Applications',
        'phone',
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
