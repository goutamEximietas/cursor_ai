'use strict';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.addColumn(
      'Candidates',
      'conversationalRecruiterRemark',
      {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: [],
      },
    );

    const [results] = await queryInterface.sequelize.query(
      `SELECT "candidateID", "recruiterRemark" FROM "Candidates";`,
    );

    const currentTimestamp = new Date().toISOString();

    for (const row of results) {
      const transformedValue = row.recruiterRemark
        ? [
            {
              message: row.recruiterRemark,
              createdBy: 'migrators@eximietas.design',
              timeStamp: currentTimestamp,
            },
          ]
        : null;

      if (transformedValue) {
        const serializedValue = JSON.stringify(transformedValue);
        await queryInterface.sequelize.query(
          `UPDATE "Candidates" SET "conversationalRecruiterRemark" = :newValue WHERE "candidateID" = :candidateID;`,
          {
            replacements: {
              newValue: serializedValue,
              candidateID: row.candidateID,
            },
          },
        );
      }
    }
  },

  down: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.removeColumn(
      'Candidates',
      'conversationalRecruiterRemark',
    );
  },
};
