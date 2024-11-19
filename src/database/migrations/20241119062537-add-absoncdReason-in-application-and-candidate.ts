'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface: any, Sequelize: any) {
    // Adding abscondReason to Candidates table
    await queryInterface.addColumn('Candidates', 'abscondReason', {
      type: Sequelize.TEXT,
      allowNull: true,
    });

    // Adding abscondReason to Applications table
    await queryInterface.addColumn('Applications', 'abscondReason', {
      type: Sequelize.TEXT,
      allowNull: true,
    });
  },

  async down(queryInterface: any, Sequelize: any) {
    // Removing abscondReason from Candidates table
    await queryInterface.removeColumn('Candidates', 'abscondReason');

    // Removing abscondReason from Applications table
    await queryInterface.removeColumn('Applications', 'abscondReason');
  },
};
