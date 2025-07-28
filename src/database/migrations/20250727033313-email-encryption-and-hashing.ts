'use strict';

const {
  hash: hashingAlgo,
  encrypt: encryptionAlgoExsisting,
} = require('../../utils/encryption.utils');

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      // 1. Add new column for emailHash
      await queryInterface.addColumn(
        'Candidates',
        'emailHash',
        {
          type: Sequelize.STRING,
          allowNull: true,
          unique: true,
        },
        { transaction },
      );

      // 2. Change email column to TEXT for encrypted values
      await queryInterface.changeColumn(
        'Candidates',
        'email',
        {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        { transaction },
      );

      // 3. Fetch existing candidates with email
      const [candidates] = await queryInterface.sequelize.query(
        `SELECT "candidateID", "email" FROM "Candidates" WHERE "email" IS NOT NULL`,
        { transaction },
      );

      // 4. Encrypt + hash emails
      for (const candidate of candidates) {
        const encrypted = encryptionAlgoExsisting(candidate.email);
        const hashed = hashingAlgo(candidate.email);

        await queryInterface.sequelize.query(
          `UPDATE "Candidates"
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
      await queryInterface.removeColumn('Candidates', 'emailHash', {
        transaction,
      });

      await queryInterface.changeColumn(
        'Candidates',
        'email',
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
