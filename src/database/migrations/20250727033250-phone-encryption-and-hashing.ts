'use strict';

const {
  hash,
  encrypt: encryptionAlgo,
} = require('../../utils/encryption.utils');

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      // 1. Add new column for phoneHash
      await queryInterface.addColumn(
        'Candidates',
        'phoneHash',
        {
          type: Sequelize.STRING,
          allowNull: true,
          unique: true,
        },
        { transaction },
      );

      // 2. Change phone column to TEXT for encryption
      await queryInterface.changeColumn(
        'Candidates',
        'phone',
        {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        { transaction },
      );

      // 3. Fetch existing candidate phone numbers
      const [candidates] = await queryInterface.sequelize.query(
        `SELECT "candidateID", "phone" FROM "Candidates" WHERE "phone" IS NOT NULL`,
        { transaction },
      );

      // 4. Encrypt + hash and update
      for (const candidate of candidates) {
        const encrypted = encryptionAlgo(candidate.phone);
        const hashed = hash(candidate.phone);

        await queryInterface.sequelize.query(
          `UPDATE "Candidates"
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
      await queryInterface.removeColumn('Candidates', 'phoneHash', {
        transaction,
      });

      await queryInterface.changeColumn(
        'Candidates',
        'phone',
        {
          type: Sequelize.STRING,
          allowNull: true,
          unique: true,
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
