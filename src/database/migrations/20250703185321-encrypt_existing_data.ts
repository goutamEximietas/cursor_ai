'use strict';

const { encrypt } = require('../../utils/encryption.utils'); // Adjust path

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      const sensitiveOfferFields = [
        'ctc',
        'fixedCTC',
        'variableCTC',
        'joiningBonus',
      ];

      const [applications] = await queryInterface.sequelize.query(
        `SELECT "applicationID", "currentCTC", "expectedCTC", "offerDetails"
         FROM "Applications"`,
        { transaction },
      );

      for (const row of applications) {
        const encryptedCTC =
          row.currentCTC != null ? encrypt(row.currentCTC) : null;
        const encryptedExpected =
          row.expectedCTC != null ? encrypt(row.expectedCTC) : null;

        let updatedOffer = null;

        if (row.offerDetails) {
          try {
            const parsed =
              typeof row.offerDetails === 'string'
                ? JSON.parse(row.offerDetails)
                : row.offerDetails;

            sensitiveOfferFields.forEach((key) => {
              if (parsed[key] != null) {
                parsed[key] = encrypt(parsed[key]);
              }
            });

            updatedOffer = JSON.stringify(parsed);
          } catch (err) {
            console.warn(
              `⚠️ Skipping malformed offerDetails for applicationID=${row.applicationID}`,
            );
          }
        }

        await queryInterface.sequelize.query(
          `UPDATE "Applications"
           SET "currentCTC" = :currentCTC,
               "expectedCTC" = :expectedCTC,
               "offerDetails" = :offerDetails
           WHERE "applicationID" = :applicationID`,
          {
            replacements: {
              currentCTC: encryptedCTC,
              expectedCTC: encryptedExpected,
              offerDetails: updatedOffer,
              applicationID: row.applicationID,
            },
            transaction,
          },
        );
      }

      await transaction.commit();
      console.log('✅ Sensitive data encrypted successfully');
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
