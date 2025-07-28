'use strict';

const { encrypt: encryption } = require('../../utils/encryption.utils'); // Adjust path if needed

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      const [candidates] = await queryInterface.sequelize.query(
        `SELECT "candidateID", "currentCTC", "expectedCTC" FROM "Candidates"`,
        { transaction },
      );

      for (const row of candidates) {
        const encryptedCTC =
          row.currentCTC != null ? encryption(row.currentCTC) : null;
        const encryptedExpected =
          row.expectedCTC != null ? encryption(row.expectedCTC) : null;

        await queryInterface.sequelize.query(
          `UPDATE "Candidates"
           SET "currentCTC" = :currentCTC,
               "expectedCTC" = :expectedCTC
           WHERE "candidateID" = :candidateID`,
          {
            replacements: {
              currentCTC: encryptedCTC,
              expectedCTC: encryptedExpected,
              candidateID: row.candidateID,
            },
            transaction,
          },
        );
      }

      await transaction.commit();
      console.log('✅ Sensitive data encrypted successfully.');
    } catch (error) {
      await transaction.rollback();
      console.error('❌ Migration failed:', error);
      throw error;
    }
  },

  down: async () => {
    console.warn(
      '⚠️  Skipping rollback: encrypted data cannot be reverted without the original key.',
    );
  },
};
