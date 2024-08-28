'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add relevantExperience to Candidates
    await queryInterface.addColumn('Candidates', 'relevantExperience', {
      type: Sequelize.FLOAT,
      allowNull: true,
    });

    // Copy data from experience to relevantExperience in Candidates
    await queryInterface.sequelize.query(`
      UPDATE "Candidates"
      SET "relevantExperience" = "experience";
    `);

    // Add relevantExperience to Applications
    await queryInterface.addColumn('Applications', 'relevantExperience', {
      type: Sequelize.FLOAT,
      allowNull: true,
    });

    // Copy data from experience to relevantExperience in Applications
    await queryInterface.sequelize.query(`
      UPDATE "Applications"
      SET "relevantExperience" = "experience";
    `);
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove relevantExperience from Candidates
    await queryInterface.removeColumn('Candidates', 'relevantExperience');

    // Remove relevantExperience from Applications
    await queryInterface.removeColumn('Applications', 'relevantExperience');
  },
};
